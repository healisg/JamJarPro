// Performance optimizations for authentication flows
export const AUTH_CACHE_DURATION = 30000; // 30 seconds
export const NETWORK_TIMEOUT = 5000; // 5 seconds

// Preload critical resources
export const preloadCriticalResources = () => {
  // Preload common API endpoints
  const preloadUrls = ['/api/user', '/api/stats'];
  
  preloadUrls.forEach(url => {
    // Use fetch with cache to preload endpoints
    fetch(url, {
      credentials: 'include',
      cache: 'force-cache'
    }).catch(() => {
      // Silently fail - this is just optimization
    });
  });
};

// Fast authentication check
export const fastAuthCheck = async (): Promise<boolean> => {
  try {
    const response = await fetch('/api/user', {
      credentials: 'include',
      signal: AbortSignal.timeout(2000) // 2 second timeout
    });
    return response.ok;
  } catch {
    return false;
  }
};

// Optimize form submissions
export const optimizedFormSubmit = async (
  url: string, 
  data: any, 
  onSuccess?: (result: any) => void,
  onError?: (error: Error) => void
) => {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
      credentials: 'include',
      signal: AbortSignal.timeout(NETWORK_TIMEOUT)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'Request failed');
    }

    const result = await response.json();
    onSuccess?.(result);
    return result;
  } catch (error) {
    onError?.(error as Error);
    throw error;
  }
};