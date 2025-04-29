import { useState, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FileIcon, UploadIcon, TrashIcon, FileTextIcon, DownloadIcon, AlertCircleIcon } from 'lucide-react';
import { Loader2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface InvoiceUploaderProps {
  gigId: number;
  existingInvoicePath?: string | null;
  onSuccess?: () => void;
}

export default function InvoiceUploader({ gigId, existingInvoicePath, onSuccess }: InvoiceUploaderProps) {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch(`/api/gigs/${gigId}/invoice`, {
        method: 'POST',
        body: formData,
        // No Content-Type header - let browser set it with boundary for multipart/form-data
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Upload failed');
      }
      
      return response.json();
    },
    onSuccess: () => {
      setFile(null);
      queryClient.invalidateQueries({ queryKey: ['/api/gigs'] });
      queryClient.invalidateQueries({ queryKey: ['/api/gigs', gigId] });
      toast({
        title: 'Invoice uploaded',
        description: 'Your invoice has been successfully uploaded.',
      });
      if (onSuccess) onSuccess();
    },
    onError: (error: any) => {
      setError(error.message || 'Failed to upload invoice. Please try again.');
      toast({
        title: 'Upload failed',
        description: error.message || 'There was a problem uploading your invoice.',
        variant: 'destructive',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest(
        'DELETE', 
        `/api/gigs/${gigId}/invoice`
      );
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete invoice');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/gigs'] });
      queryClient.invalidateQueries({ queryKey: ['/api/gigs', gigId] });
      toast({
        title: 'Invoice deleted',
        description: 'The invoice has been removed.',
      });
      if (onSuccess) onSuccess();
    },
    onError: (error: any) => {
      toast({
        title: 'Deletion failed',
        description: error.message || 'There was a problem deleting the invoice.',
        variant: 'destructive',
      });
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const selectedFile = e.target.files?.[0];
    
    if (!selectedFile) {
      return;
    }
    
    // Check file type
    const allowedFileTypes = ['.pdf', '.docx'];
    const fileExtension = selectedFile.name.substring(selectedFile.name.lastIndexOf('.')).toLowerCase();
    
    if (!allowedFileTypes.includes(fileExtension)) {
      setError('Only PDF and DOCX files are allowed');
      setFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }
    
    // Check file size (10MB max)
    if (selectedFile.size > 10 * 1024 * 1024) {
      setError('File size exceeds 10MB limit');
      setFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }
    
    setFile(selectedFile);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (!file) {
      setError('Please select a file to upload');
      return;
    }
    
    const formData = new FormData();
    formData.append('invoice', file);
    
    uploadMutation.mutate(formData);
  };

  const handleDelete = () => {
    if (confirm('Are you sure you want to remove this invoice?')) {
      deleteMutation.mutate();
    }
  };

  const getFileNameFromPath = (path: string): string => {
    if (!path) return '';
    const parts = path.split('/');
    return parts[parts.length - 1];
  };

  const getFileIcon = (path: string) => {
    if (!path) return <FileIcon className="h-10 w-10 text-gray-400" />;
    
    if (path.toLowerCase().endsWith('.pdf')) {
      return <FileTextIcon className="h-10 w-10 text-red-500" />;
    } else if (path.toLowerCase().endsWith('.docx')) {
      return <FileTextIcon className="h-10 w-10 text-blue-500" />;
    }
    
    return <FileIcon className="h-10 w-10 text-gray-400" />;
  };

  return (
    <Card className="rounded-lg shadow-sm border-gray-200">
      <CardHeader>
        <CardTitle className="text-lg">Invoice Management</CardTitle>
        <CardDescription>
          Upload PDF or DOCX invoices for this gig (max 10MB)
        </CardDescription>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircleIcon className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        
        {existingInvoicePath ? (
          <div className="mb-4">
            <div className="flex items-center space-x-4 p-4 border rounded-lg bg-gray-50">
              {getFileIcon(existingInvoicePath)}
              <div className="flex-1 overflow-hidden">
                <p className="font-medium truncate">{getFileNameFromPath(existingInvoicePath)}</p>
                <p className="text-sm text-gray-500">Invoice document</p>
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => window.open(existingInvoicePath, '_blank')}
                >
                  <DownloadIcon className="h-4 w-4" />
                </Button>
                
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleDelete}
                  disabled={deleteMutation.isPending}
                >
                  {deleteMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <TrashIcon className="h-4 w-4 text-red-500" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid w-full max-w-sm items-center gap-1.5">
              <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-gray-300 rounded-lg bg-gray-50 cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                <UploadIcon className="w-10 h-10 text-gray-400 mb-2" />
                <p className="text-sm text-gray-500">Click to select a file</p>
                {file && (
                  <div className="mt-4 px-3 py-1 bg-gray-200 rounded text-xs font-medium">
                    {file.name}
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={!file || uploadMutation.isPending}
            >
              {uploadMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                'Upload Invoice'
              )}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}