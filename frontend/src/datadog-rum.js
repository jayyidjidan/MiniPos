import { datadogRum } from '@datadog/browser-rum';
import { reactPlugin } from '@datadog/browser-rum-react';

const applicationId = import.meta.env.VITE_DATADOG_APPLICATION_ID;
const clientToken = import.meta.env.VITE_DATADOG_CLIENT_TOKEN;
const remoteConfigId = import.meta.env.VITE_DATADOG_REMOTE_CONFIGURATION_ID;

if (applicationId && clientToken) {
  datadogRum.init({
    applicationId,
    clientToken,
    site: 'datadoghq.com',

    service: 'minipos-frontend',
    env: 'lab',
    version: '1.0.0',
    
    allowedTracingUrls: [
      'http://72.155.73.39',
    ],	

    sessionSampleRate: 100,
    sessionReplaySampleRate: 100,

    trackResources: true,
    trackUserInteractions: true,
    trackLongTasks: true,

    ...(remoteConfigId
      ? { remoteConfiguration: { id: remoteConfigId } }
      : {}),

    plugins: [
      reactPlugin({ router: false }),
    ],
  });
}
