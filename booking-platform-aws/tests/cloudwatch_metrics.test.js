import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSigV4Headers,
  buildPutMetricDataFormBody,
  parseDescribeAlarmsXml,
  parseGetMetricStatisticsXml,
} from '../scripts/push_cloudwatch_metrics.mjs';

test('buildPutMetricDataFormBody encodes EC2 custom telemetry metrics accurately', () => {
  const body = buildPutMetricDataFormBody({
    namespace: 'Magnevents/EC2',
    instanceId: 'i-0e573b29f30f1f4ef',
    telemetry: {
      memPct: 68.5,
      swapPct: 18.2,
      diskPct: 34,
      appHealthy: 1,
      load1m: 0.12,
      sslDaysLeft: 89,
      count429: 4,
      count5xx: 0,
    },
  });

  const params = new URLSearchParams(body);
  assert.equal(params.get('Action'), 'PutMetricData');
  assert.equal(params.get('Namespace'), 'Magnevents/EC2');
  assert.equal(params.get('MetricData.member.1.MetricName'), 'MemoryUsedPct');
  assert.equal(params.get('MetricData.member.1.Value'), '68.5');
  assert.equal(params.get('MetricData.member.6.MetricName'), 'RateLimit429Count');
  assert.equal(params.get('MetricData.member.6.Value'), '4');
  assert.equal(params.get('MetricData.member.8.MetricName'), 'SslDaysLeft');
  assert.equal(params.get('MetricData.member.8.Value'), '89');
});

test('buildSigV4Headers produces deterministic AWS4-HMAC-SHA256 authorization headers', () => {
  const headers = buildSigV4Headers({
    method: 'POST',
    host: 'monitoring.ap-southeast-2.amazonaws.com',
    service: 'monitoring',
    region: 'ap-southeast-2',
    body: 'Action=PutMetricData',
    credentials: {
      AccessKeyId: 'AKIAEXAMPLE123456',
      SecretAccessKey: 'secret-example-key',
      Token: 'session-token-xyz',
    },
    now: new Date('2026-12-03T16:00:00.000Z'),
  });

  assert.equal(headers['X-Amz-Date'], '20261203T160000Z');
  assert.equal(headers['X-Amz-Security-Token'], 'session-token-xyz');
  assert.match(
    headers.Authorization,
    /^AWS4-HMAC-SHA256 Credential=AKIAEXAMPLE123456\/20261203\/ap-southeast-2\/monitoring\/aws4_request, SignedHeaders=content-type;host;x-amz-date;x-amz-security-token, Signature=[a-f0-9]{64}$/
  );

  const s3Headers = buildSigV4Headers({
    method: 'PUT',
    host: 'example.r2.cloudflarestorage.com',
    path: '/first/telemetry/ec2-cloudwatch-snapshot.json',
    service: 's3',
    region: 'auto',
    body: '{"ok":true}',
    credentials: { AccessKeyId: 'R2KEY', SecretAccessKey: 'R2SECRET' },
    contentType: 'application/json',
    includeContentSha256: true,
    now: new Date('2026-12-03T16:00:00.000Z'),
  });
  assert.match(s3Headers['x-amz-content-sha256'], /^[a-f0-9]{64}$/);
  assert.ok(s3Headers.Authorization.includes('SignedHeaders=content-type;host;x-amz-content-sha256;x-amz-date'));
});

test('parseDescribeAlarmsXml & parseGetMetricStatisticsXml extract nested XML fields accurately', () => {
  const alarmsXml = `
    <DescribeAlarmsResult>
      <MetricAlarms>
        <member>
          <AlarmName>Magnevents-EC2-HighCPU</AlarmName>
          <AlarmDescription>CPU &gt;= 85%</AlarmDescription>
          <StateValue>OK</StateValue>
          <StateReason>Threshold Crossed</StateReason>
          <StateUpdatedTimestamp>2026-12-03T16:10:00Z</StateUpdatedTimestamp>
          <Dimensions><member><Name>InstanceId</Name><Value>i-0e573b29f30f1f4ef</Value></member></Dimensions>
          <MetricName>CPUUtilization</MetricName>
          <Namespace>AWS/EC2</Namespace>
          <Threshold>85.0</Threshold>
          <ComparisonOperator>GreaterThanOrEqualToThreshold</ComparisonOperator>
        </member>
      </MetricAlarms>
    </DescribeAlarmsResult>`;

  const alarms = parseDescribeAlarmsXml(alarmsXml);
  assert.equal(alarms.length, 1);
  assert.equal(alarms[0].name, 'Magnevents-EC2-HighCPU');
  assert.equal(alarms[0].description, 'CPU >= 85%');
  assert.equal(alarms[0].state, 'OK');
  assert.equal(alarms[0].threshold, 85);

  const metricsXml = `
    <GetMetricStatisticsResult>
      <Datapoints>
        <member><Timestamp>2026-12-03T16:05:00Z</Timestamp><Average>2.41</Average><Unit>Percent</Unit></member>
        <member><Timestamp>2026-12-03T16:00:00Z</Timestamp><Average>1.85</Average><Unit>Percent</Unit></member>
      </Datapoints>
    </GetMetricStatisticsResult>`;
  const pts = parseGetMetricStatisticsXml(metricsXml);
  assert.equal(pts.length, 2);
  assert.equal(pts[0].average, 1.85);
  assert.equal(pts[1].average, 2.41);
});
