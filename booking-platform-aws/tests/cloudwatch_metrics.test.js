import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSigV4Headers,
  buildPutMetricDataFormBody,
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
});
