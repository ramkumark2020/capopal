@(requires: [
  'SchedulerJob',
  'authenticated-user',
  'system-user'
])
@(path: 'inbound-integration-service')
service InboundIntegrationService {
  action   updateStatusesAndSendNotification();
  action   fetchIASUsers();
  action   fetchIASGroups();
  function triggerDailyJob() returns String;
}
