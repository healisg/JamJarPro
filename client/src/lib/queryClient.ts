import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    let errorText = res.statusText;
    try {
      // Try to parse the response as JSON
      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const errorData = await res.clone().json();
        errorText = errorData.error || errorData.message || JSON.stringify(errorData);
      } else {
        errorText = await res.clone().text() || res.statusText;
      }
    } catch (e) {
      console.error("Error parsing error response:", e);
      errorText = await res.text() || res.statusText;
    }
    throw new Error(`${res.status}: ${errorText}`);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  console.log(`API Request: ${method} ${url}`, data);
  
  try {
    const res = await fetch(url, {
      method,
      headers: data ? { "Content-Type": "application/json" } : {},
      body: data ? JSON.stringify(data) : undefined,
      credentials: "include",
    });
    
    // Log response status for debugging
    console.log(`API Response: ${method} ${url} returned ${res.status}`);
    
    // We don't await throwIfResNotOk here so that the caller can handle the error
    // and parse the response if needed
    if (!res.ok) {
      console.error(`API error: ${method} ${url} returned ${res.status}`);
      // Don't throw here to allow caller to handle the error/read the response
    }
    
    return res;
  } catch (error) {
    console.error(`Network error in ${method} ${url}:`, error);
    throw error;
  }
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    let url = queryKey[0] as string;
    
    // Handle array query keys for resources with IDs and nested paths
    // e.g., ['/api/gigs', 86, 'gear'] -> '/api/gigs/86/gear'
    for (let i = 1; i < queryKey.length; i++) {
      if (queryKey[i] !== undefined) {
        url = `${url}/${queryKey[i]}`;
      }
    }
    
    const res = await fetch(url, {
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: 30000, // 30 seconds - shorter for responsiveness
      retry: 1,
      retryDelay: 500, // Faster retry
      networkMode: 'online', // Skip offline checks for speed
    },
    mutations: {
      retry: 0,
      networkMode: 'online', // Skip offline checks for speed
    },
  },
});
