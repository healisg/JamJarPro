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
    
    // Handle array query keys for resources with IDs
    if (queryKey.length > 1 && queryKey[1] !== undefined) {
      url = `${url}/${queryKey[1]}`;
    }
    
    console.log(`Fetching from: ${url}`);
    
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
      refetchOnWindowFocus: false, // Reduced aggressive refetching
      staleTime: 5 * 60 * 1000, // 5 minutes - much longer stale time
      cacheTime: 10 * 60 * 1000, // 10 minutes cache
      retry: 1,
      retryDelay: 1000,
      refetchOnMount: false, // Don't refetch if data is fresh
    },
    mutations: {
      retry: 0,
    },
  },
});
