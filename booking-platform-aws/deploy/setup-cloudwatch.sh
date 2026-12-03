#!/usr/bin/env bash
# ==============================================================================
# Provisions AWS CloudWatch Monitoring, IAM Instance Profile, Auto-Recovery
# Alarms, Log Group, SNS Email Alerts & Dashboard for Magnevents EC2
# Usage: ./deploy/setup-cloudwatch.sh [alert_email] [aws_profile]
# ==============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
if [ -f "${PROJECT_DIR}/.env.production" ]; then
  set -a
  # shellcheck disable=SC1090
  . "${PROJECT_DIR}/.env.production"
  set +a
fi

INSTANCE_ID="${EC2_INSTANCE_ID:-i-0e573b29f30f1f4ef}"
REGION="${AWS_REGION:-ap-southeast-2}"
ALERT_EMAIL="${1:-${EC2_REPORT_EMAIL:-${ADMIN_ALERT_EMAIL:-}}}"
AWS_PROFILE_NAME="${2:-magnevents}"
ROLE_NAME="MagneventsEC2CloudWatchRole"
PROFILE_NAME="MagneventsEC2CloudWatchProfile"
TOPIC_NAME="magnevents-ec2-alerts"
LOG_GROUP="/magnevents/ec2/nginx-errors"
NAMESPACE="Magnevents/EC2"

if [ -z "${ALERT_EMAIL}" ]; then
  echo "ERROR: Pass alert email as first argument or configure EC2_REPORT_EMAIL in .env.production" >&2
  exit 1
fi

AWS_CMD=(aws --profile "${AWS_PROFILE_NAME}" --region "${REGION}")

echo "[1/5] Ensuring IAM Role & Instance Profile (${ROLE_NAME})..."
TRUST_DOC='{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"ec2.amazonaws.com"},"Action":"sts:AssumeRole"}]}'
POLICY_DOC="{\"Version\":\"2012-10-17\",\"Statement\":[{\"Effect\":\"Allow\",\"Action\":[\"cloudwatch:PutMetricData\"],\"Resource\":\"*\",\"Condition\":{\"StringEquals\":{\"cloudwatch:namespace\":\"${NAMESPACE}\"}}},{\"Effect\":\"Allow\",\"Action\":[\"cloudwatch:DescribeAlarms\",\"cloudwatch:GetMetricStatistics\",\"cloudwatch:GetMetricData\",\"cloudwatch:ListMetrics\",\"ec2:DescribeInstances\",\"ec2:DescribeVolumes\"],\"Resource\":\"*\"},{\"Effect\":\"Allow\",\"Action\":[\"logs:CreateLogGroup\",\"logs:CreateLogStream\",\"logs:PutLogEvents\",\"logs:DescribeLogStreams\",\"logs:GetLogEvents\",\"logs:FilterLogEvents\"],\"Resource\":\"arn:aws:logs:${REGION}:*:log-group:${LOG_GROUP}*\"}]}"

if ! "${AWS_CMD[@]}" iam get-role --role-name "${ROLE_NAME}" >/dev/null 2>&1; then
  "${AWS_CMD[@]}" iam create-role --role-name "${ROLE_NAME}" --assume-role-policy-document "${TRUST_DOC}" >/dev/null
fi
"${AWS_CMD[@]}" iam put-role-policy --role-name "${ROLE_NAME}" --policy-name "MagneventsCloudWatchPushPolicy" --policy-document "${POLICY_DOC}"

if ! "${AWS_CMD[@]}" iam get-instance-profile --instance-profile-name "${PROFILE_NAME}" >/dev/null 2>&1; then
  "${AWS_CMD[@]}" iam create-instance-profile --instance-profile-name "${PROFILE_NAME}" >/dev/null
  "${AWS_CMD[@]}" iam add-role-to-instance-profile --instance-profile-name "${PROFILE_NAME}" --role-name "${ROLE_NAME}" >/dev/null
  sleep 8
fi

CURRENT_ASSOC="$("${AWS_CMD[@]}" ec2 describe-iam-instance-profile-associations --filters "Name=instance-id,Values=${INSTANCE_ID}" --query "IamInstanceProfileAssociations[0].AssociationId" --output text 2>/dev/null || echo "None")"
if [ "${CURRENT_ASSOC}" = "None" ] || [ -z "${CURRENT_ASSOC}" ]; then
  "${AWS_CMD[@]}" ec2 associate-iam-instance-profile --instance-id "${INSTANCE_ID}" --iam-instance-profile "Name=${PROFILE_NAME}" >/dev/null
fi

echo "[2/5] Ensuring CloudWatch Log Group (${LOG_GROUP}, 14-day retention)..."
if ! "${AWS_CMD[@]}" logs describe-log-groups --log-group-name-prefix "${LOG_GROUP}" --query "logGroups[?logGroupName=='${LOG_GROUP}'].logGroupName" --output text | grep -q "${LOG_GROUP}"; then
  "${AWS_CMD[@]}" logs create-log-group --log-group-name "${LOG_GROUP}"
fi
"${AWS_CMD[@]}" logs put-retention-policy --log-group-name "${LOG_GROUP}" --retention-in-days 14

echo "[3/5] Ensuring SNS Alert Topic & Email Subscription (${ALERT_EMAIL})..."
TOPIC_ARN="$("${AWS_CMD[@]}" sns create-topic --name "${TOPIC_NAME}" --query TopicArn --output text)"
EXISTING_SUB="$("${AWS_CMD[@]}" sns list-subscriptions-by-topic --topic-arn "${TOPIC_ARN}" --query "Subscriptions[?Endpoint=='${ALERT_EMAIL}'].SubscriptionArn" --output text 2>/dev/null || true)"
if [ -z "${EXISTING_SUB}" ] || [ "${EXISTING_SUB}" = "None" ]; then
  "${AWS_CMD[@]}" sns subscribe --topic-arn "${TOPIC_ARN}" --protocol email --notification-endpoint "${ALERT_EMAIL}" >/dev/null
fi

echo "[4/5] Configuring CloudWatch Auto-Recovery & Resource Alarms..."
"${AWS_CMD[@]}" cloudwatch put-metric-alarm \
  --alarm-name "Magnevents-EC2-SystemCheck-Recover" \
  --alarm-description "Auto-recover EC2 on AWS underlying system hardware check failure" \
  --namespace "AWS/EC2" --metric-name "StatusCheckFailed_System" \
  --dimensions "Name=InstanceId,Value=${INSTANCE_ID}" \
  --statistic Maximum --period 300 --evaluation-periods 1 --threshold 1 --comparison-operator GreaterThanOrEqualToThreshold \
  --alarm-actions "arn:aws:automate:${REGION}:ec2:recover" "${TOPIC_ARN}"

"${AWS_CMD[@]}" cloudwatch put-metric-alarm \
  --alarm-name "Magnevents-EC2-InstanceCheck-Reboot" \
  --alarm-description "Auto-reboot EC2 if OS instance reachability check fails for 10m" \
  --namespace "AWS/EC2" --metric-name "StatusCheckFailed_Instance" \
  --dimensions "Name=InstanceId,Value=${INSTANCE_ID}" \
  --statistic Maximum --period 300 --evaluation-periods 2 --threshold 1 --comparison-operator GreaterThanOrEqualToThreshold \
  --alarm-actions "arn:aws:automate:${REGION}:ec2:reboot" "${TOPIC_ARN}"

"${AWS_CMD[@]}" cloudwatch put-metric-alarm \
  --alarm-name "Magnevents-EC2-HighCPU" \
  --alarm-description "CPU utilization >= 85% for 15 minutes" \
  --namespace "AWS/EC2" --metric-name "CPUUtilization" \
  --dimensions "Name=InstanceId,Value=${INSTANCE_ID}" \
  --statistic Average --period 300 --evaluation-periods 3 --threshold 85 --comparison-operator GreaterThanOrEqualToThreshold \
  --alarm-actions "${TOPIC_ARN}"

"${AWS_CMD[@]}" cloudwatch put-metric-alarm \
  --alarm-name "Magnevents-EC2-LowCPUCredits" \
  --alarm-description "t4g.micro burstable CPUCreditBalance < 20" \
  --namespace "AWS/EC2" --metric-name "CPUCreditBalance" \
  --dimensions "Name=InstanceId,Value=${INSTANCE_ID}" \
  --statistic Minimum --period 300 --evaluation-periods 2 --threshold 20 --comparison-operator LessThanThreshold \
  --alarm-actions "${TOPIC_ARN}"

"${AWS_CMD[@]}" cloudwatch put-metric-alarm \
  --alarm-name "Magnevents-EC2-HighMemory" \
  --alarm-description "Host memory usage >= 88% for 10 minutes" \
  --namespace "${NAMESPACE}" --metric-name "MemoryUsedPct" \
  --dimensions "Name=InstanceId,Value=${INSTANCE_ID}" \
  --statistic Average --period 300 --evaluation-periods 2 --threshold 88 --comparison-operator GreaterThanOrEqualToThreshold \
  --alarm-actions "${TOPIC_ARN}"

"${AWS_CMD[@]}" cloudwatch put-metric-alarm \
  --alarm-name "Magnevents-EC2-HighDisk" \
  --alarm-description "Root EBS disk usage >= 85%" \
  --namespace "${NAMESPACE}" --metric-name "DiskUsedPct" \
  --dimensions "Name=InstanceId,Value=${INSTANCE_ID}" \
  --statistic Maximum --period 300 --evaluation-periods 2 --threshold 85 --comparison-operator GreaterThanOrEqualToThreshold \
  --alarm-actions "${TOPIC_ARN}"

"${AWS_CMD[@]}" cloudwatch put-metric-alarm \
  --alarm-name "Magnevents-App-Unhealthy" \
  --alarm-description "Docker Next.js or Nginx container unhealthy for 10 minutes" \
  --namespace "${NAMESPACE}" --metric-name "AppHealthy" \
  --dimensions "Name=InstanceId,Value=${INSTANCE_ID}" \
  --statistic Minimum --period 300 --evaluation-periods 2 --threshold 1 --comparison-operator LessThanThreshold \
  --alarm-actions "${TOPIC_ARN}"

"${AWS_CMD[@]}" cloudwatch put-metric-alarm \
  --alarm-name "Magnevents-HTTP-5xx-Spike" \
  --alarm-description "10+ HTTP 5xx server errors in 5 minutes" \
  --namespace "${NAMESPACE}" --metric-name "Http5xxCount" \
  --dimensions "Name=InstanceId,Value=${INSTANCE_ID}" \
  --statistic Maximum --period 300 --evaluation-periods 1 --threshold 10 --comparison-operator GreaterThanOrEqualToThreshold \
  --alarm-actions "${TOPIC_ARN}"

echo "[5/5] Creating CloudWatch Dashboard (Magnevents-Production-EC2)..."
DASH_BODY="{\"widgets\":[{\"type\":\"metric\",\"x\":0,\"y\":0,\"width\":12,\"height\":6,\"properties\":{\"title\":\"EC2 CPU & Burstable Credits\",\"region\":\"${REGION}\",\"metrics\":[[\"AWS/EC2\",\"CPUUtilization\",\"InstanceId\",\"${INSTANCE_ID}\",{\"label\":\"CPU %\"}],[\"AWS/EC2\",\"CPUCreditBalance\",\"InstanceId\",\"${INSTANCE_ID}\",{\"yAxis\":\"right\",\"label\":\"CPU Credits\"}]]}},{\"type\":\"metric\",\"x\":12,\"y\":0,\"width\":12,\"height\":6,\"properties\":{\"title\":\"Memory, Swap & Disk Usage (%)\",\"region\":\"${REGION}\",\"metrics\":[[\"${NAMESPACE}\",\"MemoryUsedPct\",\"InstanceId\",\"${INSTANCE_ID}\",{\"label\":\"RAM %\"}],[\"${NAMESPACE}\",\"SwapUsedPct\",\"InstanceId\",\"${INSTANCE_ID}\",{\"label\":\"Swap %\"}],[\"${NAMESPACE}\",\"DiskUsedPct\",\"InstanceId\",\"${INSTANCE_ID}\",{\"label\":\"Disk %\"}]]}},{\"type\":\"metric\",\"x\":0,\"y\":6,\"width\":12,\"height\":6,\"properties\":{\"title\":\"Container Health, HTTP 5xx & Rate Limits (429)\",\"region\":\"${REGION}\",\"metrics\":[[\"${NAMESPACE}\",\"AppHealthy\",\"InstanceId\",\"${INSTANCE_ID}\",{\"label\":\"App Healthy (1=OK)\"}],[\"${NAMESPACE}\",\"RateLimit429Count\",\"InstanceId\",\"${INSTANCE_ID}\",{\"label\":\"Rate Limited 429s\"}],[\"${NAMESPACE}\",\"Http5xxCount\",\"InstanceId\",\"${INSTANCE_ID}\",{\"label\":\"HTTP 5xx Errors\"}]]}},{\"type\":\"metric\",\"x\":12,\"y\":6,\"width\":12,\"height\":6,\"properties\":{\"title\":\"EC2 Status Checks & Network Bytes\",\"region\":\"${REGION}\",\"metrics\":[[\"AWS/EC2\",\"StatusCheckFailed\",\"InstanceId\",\"${INSTANCE_ID}\"],[\"AWS/EC2\",\"NetworkIn\",\"InstanceId\",\"${INSTANCE_ID}\",{\"yAxis\":\"right\"}],[\"AWS/EC2\",\"NetworkOut\",\"InstanceId\",\"${INSTANCE_ID}\",{\"yAxis\":\"right\"}]]}}]}"
"${AWS_CMD[@]}" cloudwatch put-dashboard --dashboard-name "Magnevents-Production-EC2" --dashboard-body "${DASH_BODY}" >/dev/null

echo "SUCCESS: CloudWatch IAM Role, 8 Alarms, Auto-Recovery, Log Group & Dashboard configured."
