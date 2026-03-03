import axios from 'axios';

export const apiClient = axios.create({
  baseURL: 'http://localhost:3000',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach auth token to every request automatically
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // --- API CALL TRACKER ---
  (config as any).metadata = { startTime: new Date() };
  return config;
});

// Logs for tracking API behavior and re-renders
const apiStats: Record<string, { count: number; duration: string }> = {};

apiClient.interceptors.response.use(
  (response) => {
    const config = response.config as any;
    const duration = new Date().getTime() - config.metadata.startTime.getTime();
    const endpoint = `${config.method?.toUpperCase()} ${config.url}`;

    // Update Stats
    if (!apiStats[endpoint]) {
      apiStats[endpoint] = { count: 0, duration: "" };
    }
    apiStats[endpoint].count++;
    apiStats[endpoint].duration = `${duration}ms`;

    // --- LIVE DASHBOARD ---
    console.clear();
    console.log("%c🚀 API PERFORMANCE DASHBOARD", "color: #00ff00; font-weight: bold; font-size: 14px;");
    console.table(Object.keys(apiStats).map(key => ({
      Endpoint: key,
      "Total Calls": apiStats[key].count,
      "Last Response Time": apiStats[key].duration
    })));

    return response;
  },
  (error) => {
    const config = error.config;
    if (config && config.metadata) {
      const duration = new Date().getTime() - config.metadata.startTime.getTime();
      console.error(`❌ [API ERROR] ${config.method?.toUpperCase()} ${config.url} | ${duration}ms`);
    }
    return Promise.reject(error);
  }
);
