import { useState, useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { queryClient } from '@/lib/queryClient';
import { Upload as FileUpIcon, FileText, Trash as TrashIcon, File as FileIcon, Download as DownloadIcon } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface InvoiceUploaderProps {
  gigId: number;
  existingInvoicePath?: string | null;
  onSuccess?: () => void;
}

export default function InvoiceUploader({ gigId, existingInvoicePath, onSuccess }: InvoiceUploaderProps) {
  const { toast } = useToast();
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetUpload = () => {
    setUploadProgress(0);
    setErrorMessage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Upload invoice mutation
  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      setUploadProgress(0);
      setErrorMessage(null);

      return new Promise<{ invoicePath: string }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        
        xhr.open('POST', `/api/gigs/${gigId}/invoice`, true);
        
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const percentComplete = Math.round((event.loaded / event.total) * 100);
            setUploadProgress(percentComplete);
          }
        };
        
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const response = JSON.parse(xhr.responseText);
              resolve(response);
            } catch (error) {
              reject(new Error('Invalid response format'));
            }
          } else {
            try {
              const errorResponse = JSON.parse(xhr.responseText);
              reject(new Error(errorResponse.message || 'Upload failed'));
            } catch (e) {
              reject(new Error(`Upload failed with status ${xhr.status}`));
            }
          }
        };
        
        xhr.onerror = () => {
          reject(new Error('Network error occurred'));
        };
        
        xhr.send(formData);
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/gigs', gigId] });
      toast({
        title: 'Invoice uploaded',
        description: 'Your invoice has been uploaded successfully.',
      });
      if (onSuccess) onSuccess();
      resetUpload();
    },
    onError: (error: Error) => {
      setErrorMessage(error.message);
      toast({
        title: 'Upload failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Delete invoice mutation
  const deleteMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/gigs/${gigId}/invoice`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to delete invoice');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/gigs', gigId] });
      toast({
        title: 'Invoice deleted',
        description: 'Your invoice has been deleted successfully.',
      });
      if (onSuccess) onSuccess();
    },
    onError: (error: Error) => {
      toast({
        title: 'Delete failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    // Check if the file is a PDF or DOCX
    if (file.type !== 'application/pdf' && 
        file.type !== 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      setErrorMessage('Only PDF and DOCX files are allowed');
      toast({
        title: 'Invalid file type',
        description: 'Only PDF and DOCX files are allowed.',
        variant: 'destructive',
      });
      return;
    }
    
    // Check if the file size is less than 5MB
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      setErrorMessage('File size should be less than 5MB');
      toast({
        title: 'File too large',
        description: 'Please upload a file smaller than 5MB.',
        variant: 'destructive',
      });
      return;
    }
    
    const formData = new FormData();
    formData.append('invoice', file);
    
    uploadMutation.mutate(formData);
  };

  const handleDeleteInvoice = () => {
    if (window.confirm('Are you sure you want to delete this invoice?')) {
      deleteMutation.mutate();
    }
  };

  // Get the file name from the path
  const getFileName = (path: string) => {
    if (!path) return '';
    return path.split('/').pop() || 'Invoice';
  };

  // Get appropriate icon based on file type
  const getFileIcon = (path: string) => {
    if (!path) return <FileIcon className="h-8 w-8" />;
    
    if (path.endsWith('.pdf')) {
      return <FileIcon className="h-8 w-8 text-red-500" />;
    } else if (path.endsWith('.docx')) {
      return <FileText className="h-8 w-8 text-blue-500" />;
    }
    
    return <FileIcon className="h-8 w-8 text-gray-500" />;
  };

  const isPending = uploadMutation.isPending || deleteMutation.isPending;

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-lg">Invoice</CardTitle>
        <CardDescription>
          Upload or view the invoice for this gig
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        {errorMessage && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4 mr-2" />
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        )}
        
        {existingInvoicePath ? (
          <div className="border rounded-md p-4">
            <div className="flex items-center">
              {getFileIcon(existingInvoicePath)}
              <div className="ml-3 flex-1">
                <p className="font-medium">{getFileName(existingInvoicePath)}</p>
                <p className="text-sm text-muted-foreground">
                  Invoice attached to this gig
                </p>
              </div>
              <div className="flex space-x-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  asChild
                >
                  <a href={existingInvoicePath} target="_blank" rel="noopener noreferrer" download>
                    <DownloadIcon className="h-4 w-4 mr-1" />
                    Download
                  </a>
                </Button>
                <Button 
                  variant="destructive" 
                  size="sm" 
                  onClick={handleDeleteInvoice} 
                  disabled={isPending}
                >
                  <TrashIcon className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center border border-dashed rounded-md p-8">
            <FileUpIcon className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No invoice attached</h3>
            <p className="text-sm text-muted-foreground text-center mb-4">
              Upload a PDF or DOCX file (max 5MB)
            </p>
            
            {uploadProgress > 0 && uploadProgress < 100 && (
              <div className="w-full mb-4">
                <Progress value={uploadProgress} className="h-2" />
                <p className="text-xs text-center mt-1">{uploadProgress}% uploaded</p>
              </div>
            )}
            
            <div className="flex space-x-2">
              <Button 
                variant="outline" 
                onClick={() => fileInputRef.current?.click()} 
                disabled={isPending}
              >
                Select File
              </Button>
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept=".pdf,.docx"
                onChange={handleFileChange}
              />
            </div>
          </div>
        )}
      </CardContent>
      
      <CardFooter className="text-xs text-muted-foreground">
        Accepted formats: PDF, DOCX. Maximum size: 5MB.
      </CardFooter>
    </Card>
  );
}