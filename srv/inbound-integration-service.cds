@(requires: [
  'SchedulerJob',
  'authenticated-user',
  'system-user'
])
@(path: 'inbound-integration-service')
service InboundIntegrationService {
  function triggerDailyJob() returns String;
}
