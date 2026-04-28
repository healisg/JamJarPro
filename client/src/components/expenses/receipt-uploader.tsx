import { useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Upload, File, Trash2, AlertTriangle, Check, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';

interface ReceiptUploaderProps {
  expenseId: number;
  existingReceiptPath: string | null;
  receipts?: string[];
}

export default function ReceiptUploader({ expenseId, existingReceiptPath, receipts = [] }: ReceiptUploaderProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  // Build the list of all receipts from props
  const allReceipts = existingReceiptPath
    ? [existingReceiptPath, ...receipts.filter(r => r !== existingReceiptPath)]
    : [...receipts];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    const fileType = selectedFile.type;
    if (!fileType.match(/pdf|image\/(jpeg|jpg|png|gif)/)) {
      setError('Please select a PDF or image file');
      return;
    }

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

      setFile(null);

      queryClient.invalidateQueries({ queryKey: ['/api/expenses', expenseId] });
      queryClient.invalidateQueries({ queryKey: ['/api/expenses'] });

      toast({
        title: 'Receipt uploaded',
        description: 'Your receipt has been successfully uploaded.',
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

  const viewReceipt = async (receiptKey: string) => {
    try {
      const params = receiptKey ? `?key=${encodeURIComponent(receiptKey)}` : '';
      const response = await fetch(`/api/expenses/${expenseId}/receipt/url${params}`, { credentials: 'include' });
      if (!response.ok) throw new Error('Failed to get file URL');
      const data = await response.json();
      window.open(data.url, '_blank');
    } catch (err: any) {
      toast({
        title: 'Could not open receipt',
        description: err.message || 'Failed to retrieve the file.',
        variant: 'destructive',
      });
    }
  };

  const deleteReceipt = async (receiptKey: string) => {
    setIsUploading(true);
    try {
      const response = await fetch(`/api/expenses/${expenseId}/receipt`, {
        method: 'DELETE',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: receiptKey }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete receipt');
      }
      queryClient.invalidateQueries({ queryKey: ['/api/expenses', expenseId] });
      queryClient.invalidateQueries({ queryKey: ['/api/expenses'] });
      toast({ title: 'Receipt deleted', description: 'Your receipt has been deleted.' });
    } catch (err: any) {
      toast({ title: 'Deletion failed', description: err.message, variant: 'destructive' });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Receipts</CardTitle>
          <CardDescription>Upload receipts for this expense</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        {allReceipts.length > 0 ? (
          <div className="space-y-4">
            {allReceipts.map((receiptKey, index) => (
              <div key={receiptKey || index} className="flex items-center p-4 bg-muted/50 border border-border rounded-md">
                <File className="h-8 w-8 text-muted-foreground mr-3" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    Receipt {allReceipts.length > 1 ? `#${index + 1}` : ''}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {receiptKey.split('/').pop()}
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => { e.preventDefault(); viewReceipt(receiptKey); }}
                  >
                    View
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => { e.preventDefault(); deleteReceipt(receiptKey); }}
                    disabled={isUploading}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}

            <div className="mt-4 pt-4 border-t border-border">
              <p className="text-sm text-muted-foreground mb-3">Add another receipt</p>
              <div className="flex flex-col space-y-3">
                <div className="relative">
                  <Button variant="outline" disabled={isUploading} className="relative w-full">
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
                      <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setFile(null)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="flex justify-end">
                      <Button onClick={uploadReceipt} disabled={isUploading} className="flex items-center">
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
              <p className="text-sm text-muted-foreground mb-1">Drag and drop or click to upload</p>
              <p className="text-xs text-muted-foreground mb-4">PDF, JPG, PNG (Max 10MB)</p>

              <div className="relative">
                <Button variant="outline" disabled={isUploading} className="relative">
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
                  <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setFile(null)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex justify-end">
                  <Button onClick={uploadReceipt} disabled={isUploading} className="flex items-center">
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
