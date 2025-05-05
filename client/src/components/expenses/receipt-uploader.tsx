import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Upload, File, Trash2, AlertTriangle, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';

interface ReceiptUploaderProps {
  expenseId: number;
  existingReceiptPath: string | null;
  receipts?: string[]; // Array of receipt paths
}

export default function ReceiptUploader({ expenseId, existingReceiptPath, receipts = [] }: ReceiptUploaderProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  
  // Combine existing receipt path with receipts array for backward compatibility
  const allReceipts = existingReceiptPath 
    ? [existingReceiptPath, ...receipts.filter(r => r !== existingReceiptPath)]
    : [...receipts];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;
    
    // Check file type (only allow PDFs and images)
    const fileType = selectedFile.type;
    if (!fileType.match(/pdf|image\/(jpeg|jpg|png|gif)/)) {
      setError('Please select a PDF or image file');
      return;
    }
    
    // Check file size (limit to 10MB)
    if (selectedFile.size > 10 * 1024 * 1024) {
      setError('File size exceeds 10MB limit');
      return;
    }
    
    setFile(selectedFile);
    setError(null);
  };

  const uploadReceipt = async () => {
    if (!file) return;
    
    setIsUploading(true);
    setError(null);
    
    try {
      const formData = new FormData();
      formData.append('receipt', file);
      
      const response = await fetch(`/api/expenses/${expenseId}/receipt`, {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to upload receipt');
      }
      
      // Reset file input
      setFile(null);
      
      // Invalidate queries to refresh the expense data
      queryClient.invalidateQueries({ queryKey: ['/api/expenses', expenseId] });
      queryClient.invalidateQueries({ queryKey: ['/api/expenses'] });
      
      toast({
        title: 'Receipt uploaded',
        description: 'Your receipt has been successfully uploaded.',
        variant: 'default',
      });
    } catch (err: any) {
      console.error('Error uploading receipt:', err);
      setError(err.message || 'Failed to upload receipt');
      
      toast({
        title: 'Upload failed',
        description: err.message || 'There was a problem uploading your receipt.',
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const deleteReceipt = async () => {
    if (!existingReceiptPath) return;
    
    setIsUploading(true);
    
    try {
      const response = await apiRequest('DELETE', `/api/expenses/${expenseId}/receipt`);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete receipt');
      }
      
      // Invalidate queries to refresh the expense data
      queryClient.invalidateQueries({ queryKey: ['/api/expenses', expenseId] });
      queryClient.invalidateQueries({ queryKey: ['/api/expenses'] });
      
      toast({
        title: 'Receipt deleted',
        description: 'Your receipt has been successfully deleted.',
        variant: 'default',
      });
    } catch (err: any) {
      console.error('Error deleting receipt:', err);
      setError(err.message || 'Failed to delete receipt');
      
      toast({
        title: 'Deletion failed',
        description: err.message || 'There was a problem deleting your receipt.',
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const viewReceipt = (receiptPath: string) => {
    if (receiptPath) {
      // We need to ensure correct path structure for both receipt formats:
      // 1. "/uploads/receipts/filename.pdf" (new format)
      // 2. "uploads/receipts/filename.pdf" (without leading slash)
      // 3. "path/to/receipts/filename.pdf" (old format)
      
      let filePath;
      
      if (receiptPath.startsWith('/uploads/')) {
        // Already correctly formatted with leading slash
        filePath = receiptPath;
      } else if (receiptPath.startsWith('uploads/')) {
        // Add leading slash
        filePath = '/' + receiptPath;
      } else {
        // Get just the filename and construct path to uploads/receipts
        const filename = receiptPath.split('/').pop();
        filePath = `/uploads/receipts/${filename}`;
      }
      
      console.log('Opening receipt at path:', filePath);
      window.open(filePath, '_blank');
    }
  };
  
  const deleteReceiptByPath = async (receiptPath: string) => {
    if (!receiptPath) return;
    
    setIsUploading(true);
    
    try {
      const fileName = receiptPath.split('/').pop();
      const response = await apiRequest('DELETE', `/api/expenses/${expenseId}/receipt/${encodeURIComponent(fileName!)}`);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete receipt');
      }
      
      // Invalidate queries to refresh the expense data
      queryClient.invalidateQueries({ queryKey: ['/api/expenses', expenseId] });
      queryClient.invalidateQueries({ queryKey: ['/api/expenses'] });
      
      toast({
        title: 'Receipt deleted',
        description: 'Your receipt has been successfully deleted.',
        variant: 'default',
      });
    } catch (err: any) {
      console.error('Error deleting receipt:', err);
      setError(err.message || 'Failed to delete receipt');
      
      toast({
        title: 'Deletion failed',
        description: err.message || 'There was a problem deleting your receipt.',
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Receipts</CardTitle>
        <CardDescription>
          Upload receipts for this expense
        </CardDescription>
      </CardHeader>
      <CardContent>
        {allReceipts.length > 0 ? (
          <div className="space-y-4">
            {allReceipts.map((receiptPath, index) => (
              <div key={receiptPath || index} className="flex items-center p-4 bg-muted/50 border border-border rounded-md">
                <File className="h-8 w-8 text-muted-foreground mr-3" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    Receipt {allReceipts.length > 1 ? `#${index + 1}` : ''}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {receiptPath.split('/').pop()}
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.preventDefault();
                      viewReceipt(receiptPath);
                    }}
                  >
                    View
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.preventDefault();
                      receiptPath === existingReceiptPath ? deleteReceipt() : deleteReceiptByPath(receiptPath);
                    }}
                    disabled={isUploading}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
            
            {/* Allow additional receipt uploads */}
            <div className="mt-4 pt-4 border-t border-border">
              <p className="text-sm text-muted-foreground mb-3">
                Add another receipt
              </p>
              <div className="flex flex-col space-y-3">
                <div className="relative">
                  <Button
                    variant="outline"
                    disabled={isUploading}
                    className="relative w-full"
                  >
                    {isUploading ? 'Uploading...' : 'Select Another File'}
                    <input
                      type="file"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      onChange={handleFileChange}
                      accept=".pdf,.jpg,.jpeg,.png"
                      disabled={isUploading}
                    />
                  </Button>
                </div>
                
                {error && (
                  <div className="flex items-center p-3 text-sm bg-destructive/10 text-destructive rounded-md">
                    <AlertTriangle className="h-4 w-4 mr-2 flex-shrink-0" />
                    {error}
                  </div>
                )}
                
                {file && (
                  <>
                    <div className="flex items-center p-3 bg-muted/50 rounded-md">
                      <File className="h-5 w-5 text-muted-foreground mr-3" />
                      <span className="text-sm truncate">{file.name}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="ml-auto"
                        onClick={() => setFile(null)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    
                    <div className="flex justify-end">
                      <Button
                        onClick={uploadReceipt}
                        disabled={isUploading}
                        className="flex items-center"
                      >
                        {isUploading ? 'Uploading...' : 'Upload Receipt'}
                        {!isUploading && <Check className="ml-2 h-4 w-4" />}
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col items-center justify-center py-6 px-4 border-2 border-dashed border-muted rounded-md">
              <Upload className="h-10 w-10 text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground mb-1">
                Drag and drop or click to upload
              </p>
              <p className="text-xs text-muted-foreground mb-4">
                PDF, JPG, PNG (Max 10MB)
              </p>
              
              <div className="relative">
                <Button
                  variant="outline"
                  disabled={isUploading}
                  className="relative"
                >
                  {isUploading ? 'Uploading...' : 'Select File'}
                  <input
                    type="file"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    onChange={handleFileChange}
                    accept=".pdf,.jpg,.jpeg,.png"
                    disabled={isUploading}
                  />
                </Button>
              </div>
            </div>
            
            {error && (
              <div className="flex items-center p-3 text-sm bg-destructive/10 text-destructive rounded-md">
                <AlertTriangle className="h-4 w-4 mr-2 flex-shrink-0" />
                {error}
              </div>
            )}
            
            {file && (
              <>
                <div className="flex items-center p-3 bg-muted/50 rounded-md">
                  <File className="h-5 w-5 text-muted-foreground mr-3" />
                  <span className="text-sm truncate">{file.name}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ml-auto"
                    onClick={() => setFile(null)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                
                <div className="flex justify-end">
                  <Button
                    onClick={uploadReceipt}
                    disabled={isUploading}
                    className="flex items-center"
                  >
                    {isUploading ? 'Uploading...' : 'Upload Receipt'}
                    {!isUploading && <Check className="ml-2 h-4 w-4" />}
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}