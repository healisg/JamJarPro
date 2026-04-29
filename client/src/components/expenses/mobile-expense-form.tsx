import React, { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { CalendarIcon, Receipt, DollarSign, FileText, X, ArrowLeft, ArrowRight, Camera, Upload, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Gig } from "@shared/schema";

const mobileExpenseSchema = z.object({
  title: z.string().min(1, "Expense title is required"),
  amount: z.string().min(1, "Amount is required").refine(val => !isNaN(parseFloat(val)) && parseFloat(val) > 0, {
    message: "Amount must be a positive number",
  }),
  category: z.enum(["travel", "equipment", "lodging", "food", "marketing", "transportation", "merchandise", "other"]),
  date: z.date({ required_error: "Date is required" }),
  gigId: z.number().optional(),
  notes: z.string().optional(),
  receiptUrl: z.string().optional(),
});

type MobileExpenseFormValues = z.infer<typeof mobileExpenseSchema>;

interface MobileExpenseFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: MobileExpenseFormValues) => void;
  defaultValues?: Partial<MobileExpenseFormValues>;
  initialStep?: number;
}

export function MobileExpenseForm({ open, onOpenChange, onSubmit, defaultValues, initialStep }: MobileExpenseFormProps) {
  const [currentStep, setCurrentStep] = useState(initialStep || 0);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  
  const [quickTemplates] = useState([
    { name: "Travel", category: "travel", amount: "50", icon: "✈️" },
    { name: "Equipment", category: "equipment", amount: "200", icon: "🎸" },
    { name: "Food", category: "food", amount: "25", icon: "🍕" },
    { name: "Lodging", category: "lodging", amount: "150", icon: "🏨" },
  ]);

  const form = useForm<MobileExpenseFormValues>({
    resolver: zodResolver(mobileExpenseSchema),
    defaultValues: {
      title: "",
      amount: "",
      category: "other",
      date: new Date(),
      notes: "",
      receiptUrl: "",
      ...defaultValues,
    },
  });

  // Reset form when defaultValues change (for editing)
  useEffect(() => {
    if (defaultValues && open) {
      form.reset({
        title: defaultValues.title || "",
        amount: defaultValues.amount || "",
        category: defaultValues.category || "other",
        date: defaultValues.date || new Date(),
        notes: defaultValues.notes || "",
        receiptUrl: defaultValues.receiptUrl || "",
        gigId: defaultValues.gigId,
      });
    } else if (open && !defaultValues) {
      // Reset to empty form for new expense
      form.reset({
        title: "",
        amount: "",
        category: "other",
        date: new Date(),
        notes: "",
        receiptUrl: "",
        gigId: undefined,
      });
    }
  }, [defaultValues, open, form]);

  // Reset step when dialog opens with initialStep
  useEffect(() => {
    if (open) {
      setCurrentStep(initialStep || 0);
    }
  }, [open, initialStep]);

  // Fetch gigs for dropdown
  const { data: gigs } = useQuery<Gig[]>({
    queryKey: ["/api/gigs"],
    enabled: open,
  });

  const { handleSubmit, setValue, watch, formState: { errors } } = form;

  const watchedValues = watch();

  const steps = [
    {
      title: "Expense Details",
      icon: <Receipt className="w-5 h-5" />,
      fields: ["title", "amount", "category"],
    },
    {
      title: "Date & Gig",
      icon: <CalendarIcon className="w-5 h-5" />,
      fields: ["date", "gigId"],
    },
    {
      title: "Additional Info",
      icon: <FileText className="w-5 h-5" />,
      fields: ["notes", "receiptUrl"],
    },
  ];

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleTemplateSelect = (template: typeof quickTemplates[0]) => {
    setValue("title", template.name + " Expense");
    setValue("category", template.category as any);
    setValue("amount", template.amount);
  };

  const handleFormSubmit = async (data: MobileExpenseFormValues) => {
    try {
      setIsSubmitting(true);
      const formattedData = {
        ...data,
        amount: parseFloat(data.amount),
        gigId: data.gigId || undefined,
      };
      
      console.log("Mobile form submitting data:", formattedData);
      
      // Add timeout to prevent infinite hanging
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Request timeout')), 30000); // 30 second timeout
      });
      
      await Promise.race([
        onSubmit(formattedData as any),
        timeoutPromise
      ]);
      
      // Reset form and close dialog on success
      form.reset();
      setCurrentStep(0);
      setCapturedImage(null);
      onOpenChange(false);
      
    } catch (error) {
      console.error("Mobile form submission error:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to add expense. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset current step when opening/closing
  useEffect(() => {
    if (open) {
      setIsSubmitting(false); // Reset submitting state when opening
    } else {
      // Clean up camera when closing
      stopCamera();
      setCapturedImage(null);
      setIsSubmitting(false); // Reset submitting state when closing
    }
  }, [open]);

  // Safety net: Reset submitting state if it's been stuck for too long
  useEffect(() => {
    if (isSubmitting) {
      const timeout = setTimeout(() => {
        console.warn("Form submission taking too long, resetting state");
        setIsSubmitting(false);
        toast({
          title: "Submission timeout",
          description: "The form submission is taking longer than expected. Please try again.",
          variant: "destructive",
        });
      }, 45000); // 45 second safety timeout

      return () => clearTimeout(timeout);
    }
  }, [isSubmitting, toast]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } // Use back camera on mobile
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setShowCamera(true);
      }
    } catch (error) {
      console.error('Error accessing camera:', error);
      alert('Unable to access camera. Please check permissions.');
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setShowCamera(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        try {
          ctx.drawImage(video, 0, 0);
          const imageData = canvas.toDataURL('image/jpeg', 0.8);
          
          // Check the size of the captured image (base64 string size approximation)
          const sizeInBytes = (imageData.length * 3) / 4;
          const maxSize = 5 * 1024 * 1024; // 5MB
          
          if (sizeInBytes > maxSize) {
            toast({
              title: "Image too large",
              description: "The captured image is too large. Please try capturing from a closer distance or with better lighting.",
              variant: "destructive",
            });
            stopCamera();
            return;
          }
          
          setCapturedImage(imageData);
          setValue('receiptUrl', imageData);
          stopCamera();
          
          // Show success notification
          toast({
            title: "Photo captured successfully",
            description: `Receipt photo (${(sizeInBytes / 1024 / 1024).toFixed(2)}MB) has been captured and attached.`,
            variant: "default",
          });
        } catch (error) {
          console.error('Error capturing photo:', error);
          toast({
            title: "Capture failed",
            description: "There was an error capturing the photo. Please try again.",
            variant: "destructive",
          });
          stopCamera();
        }
      }
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Check file size (limit to 5MB)
      const maxSize = 5 * 1024 * 1024; // 5MB in bytes
      if (file.size > maxSize) {
        toast({
          title: "File too large",
          description: "Please select an image smaller than 5MB.",
          variant: "destructive",
        });
        // Reset file input
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        return;
      }

      // Check file type
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!validTypes.includes(file.type)) {
        toast({
          title: "Invalid file type",
          description: "Please select a valid image file (JPEG, PNG, GIF, or WebP).",
          variant: "destructive",
        });
        // Reset file input
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        setCapturedImage(result);
        setValue('receiptUrl', result);
        
        // Show success notification
        toast({
          title: "Image uploaded successfully",
          description: `Receipt image (${(file.size / 1024 / 1024).toFixed(2)}MB) has been attached.`,
          variant: "default",
        });
      };
      
      reader.onerror = () => {
        toast({
          title: "Upload failed",
          description: "There was an error reading the file. Please try again.",
          variant: "destructive",
        });
        // Reset file input
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      };
      
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setCapturedImage(null);
    setValue('receiptUrl', '');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    
    toast({
      title: "Image removed",
      description: "Receipt image has been removed from the expense.",
      variant: "default",
    });
  };

  const progressPercentage = ((currentStep + 1) / steps.length) * 100;

  const getCurrentStepErrors = () => {
    const currentFields = steps[currentStep]?.fields || [];
    return currentFields.some(field => errors[field as keyof typeof errors]);
  };

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px] max-h-[95vh] p-0 gap-0">
        <div className="flex flex-col h-full max-h-[95vh]">
          {/* Header */}
          <DialogHeader className="px-6 py-4 border-b bg-gradient-to-r from-blue-50 to-purple-50">
            <DialogTitle className="text-lg font-semibold text-foreground">
              Add Expense
            </DialogTitle>

            {/* Progress Bar */}
            <div className="mt-3">
              <div className="flex justify-between text-xs text-muted-foreground mb-2">
                <span>Step {currentStep + 1} of {steps.length}</span>
                <span>{Math.round(progressPercentage)}% Complete</span>
              </div>
              <Progress value={progressPercentage} className="h-2" />
            </div>

            {/* Step Indicators */}
            <div className="flex justify-center mt-3 space-x-2">
              {steps.map((step, index) => (
                <div
                  key={index}
                  className={`flex items-center space-x-1 px-3 py-1 rounded-full text-xs ${
                    index === currentStep
                      ? "bg-blue-100 text-blue-700"
                      : index < currentStep
                      ? "bg-green-100 text-green-700"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {step.icon}
                  <span className="hidden sm:inline">{step.title}</span>
                </div>
              ))}
            </div>
          </DialogHeader>

          {/* Form Content */}
          <ScrollArea className="flex-1 px-6 py-4">
            <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
              {/* Step 1: Expense Details */}
              {currentStep === 0 && (
                <div className="space-y-6">
                  {/* Quick Templates */}
                  <div>
                    <Label className="text-sm font-medium text-foreground mb-2 block">
                      Quick Templates
                    </Label>
                    <div className="grid grid-cols-2 gap-2">
                      {quickTemplates.map((template) => (
                        <Button
                          key={template.name}
                          type="button"
                          variant="outline"
                          className="h-16 flex flex-col items-center justify-center gap-1 text-xs p-2"
                          onClick={() => handleTemplateSelect(template)}
                        >
                          <span className="text-lg leading-none">{template.icon}</span>
                          <span className="font-medium leading-none">{template.name}</span>
                          <span className="text-muted-foreground leading-none">£{template.amount}</span>
                        </Button>
                      ))}
                    </div>
                  </div>

                  {/* Expense Title */}
                  <div className="space-y-2">
                    <Label htmlFor="title" className="text-sm font-medium text-foreground">
                      Expense Title *
                    </Label>
                    <Input
                      id="title"
                      placeholder="e.g., Flight to venue"
                      {...form.register("title")}
                      className={errors.title ? "border-red-500" : ""}
                    />
                    {errors.title && (
                      <p className="text-sm text-red-600">{errors.title.message}</p>
                    )}
                  </div>

                  {/* Amount */}
                  <div className="space-y-2">
                    <Label htmlFor="amount" className="text-sm font-medium text-foreground">
                      Amount (£) *
                    </Label>
                    <Input
                      id="amount"
                      type="number"
                      min="0.01"
                      step="0.01"
                      placeholder="0.00"
                      {...form.register("amount")}
                      className={errors.amount ? "border-red-500" : ""}
                    />
                    {errors.amount && (
                      <p className="text-sm text-red-600">{errors.amount.message}</p>
                    )}
                  </div>

                  {/* Category */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-foreground">
                      Category *
                    </Label>
                    <Select
                      value={watchedValues.category}
                      onValueChange={(value) => setValue("category", value as any)}
                    >
                      <SelectTrigger className={errors.category ? "border-red-500" : ""}>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="travel">Travel ✈️</SelectItem>
                        <SelectItem value="equipment">Equipment 🎸</SelectItem>
                        <SelectItem value="lodging">Lodging 🏨</SelectItem>
                        <SelectItem value="food">Food 🍕</SelectItem>
                        <SelectItem value="marketing">Marketing 📢</SelectItem>
                        <SelectItem value="transportation">Transportation 🚗</SelectItem>
                        <SelectItem value="merchandise">Merchandise 👕</SelectItem>
                        <SelectItem value="other">Other 📝</SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.category && (
                      <p className="text-sm text-red-600">{errors.category.message}</p>
                    )}
                  </div>
                </div>
              )}

              {/* Step 2: Date & Gig */}
              {currentStep === 1 && (
                <div className="space-y-6">
                  {/* Date */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-foreground">
                      Date *
                    </Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={`w-full justify-start text-left font-normal ${
                            !watchedValues.date && "text-muted-foreground"
                          } ${errors.date ? "border-red-500" : ""}`}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {watchedValues.date ? (
                            format(watchedValues.date, "PPP")
                          ) : (
                            <span>Select date</span>
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={watchedValues.date}
                          onSelect={(date) => setValue("date", date!)}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    {errors.date && (
                      <p className="text-sm text-red-600">{errors.date.message}</p>
                    )}
                  </div>

                  {/* Associated Gig */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-foreground">
                      Associated Gig (Optional)
                    </Label>
                    <Select
                      value={watchedValues.gigId?.toString() || "none"}
                      onValueChange={(value) => setValue("gigId", value === "none" ? undefined : parseInt(value))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Link to a gig (optional)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {gigs?.map((gig) => (
                          <SelectItem key={gig.id} value={gig.id.toString()}>
                            {gig.title} - {format(new Date(gig.date), "MMM d")}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Link this expense to a specific gig for better tracking
                    </p>
                  </div>
                </div>
              )}

              {/* Step 3: Additional Info */}
              {currentStep === 2 && (
                <div className="space-y-6">
                  {/* Notes */}
                  <div className="space-y-2">
                    <Label htmlFor="notes" className="text-sm font-medium text-foreground">
                      Notes (Optional)
                    </Label>
                    <Textarea
                      id="notes"
                      placeholder="Additional details about this expense"
                      className="min-h-[100px] resize-none"
                      {...form.register("notes")}
                    />
                  </div>

                  {/* Receipt Section */}
                  <div className="space-y-4">
                    <Label className="text-sm font-medium text-foreground">
                      Receipt (Optional)
                    </Label>
                    
                    {/* Camera/Upload Options */}
                    {!capturedImage && !showCamera && (
                      <div className="grid grid-cols-3 gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          className="h-20 flex flex-col items-center justify-center gap-1 text-xs"
                          onClick={startCamera}
                        >
                          <Camera className="w-5 h-5" />
                          <span>Camera</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          className="h-20 flex flex-col items-center justify-center gap-1 text-xs"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <Upload className="w-5 h-5" />
                          <span>Upload</span>
                        </Button>
                        <div className="h-20 flex flex-col items-center justify-center gap-1 text-xs text-muted-foreground border border-dashed border-border rounded">
                          <FileText className="w-5 h-5" />
                          <span>URL Below</span>
                        </div>
                      </div>
                    )}

                    {/* Hidden file input */}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                      onChange={handleFileUpload}
                      className="hidden"
                    />

                    {/* Camera View */}
                    {showCamera && (
                      <div className="space-y-3">
                        <div className="relative">
                          <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            className="w-full rounded-lg bg-black"
                            style={{ aspectRatio: '4/3' }}
                          />
                          <canvas ref={canvasRef} className="hidden" />
                        </div>
                        <div className="flex justify-center space-x-3">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={stopCamera}
                          >
                            Cancel
                          </Button>
                          <Button
                            type="button"
                            onClick={capturePhoto}
                            className="bg-blue-600 hover:bg-blue-700"
                          >
                            <Camera className="w-4 h-4 mr-2" />
                            Capture
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* Captured Image Preview */}
                    {capturedImage && (
                      <div className="space-y-3">
                        <div className="relative">
                          <img
                            src={capturedImage}
                            alt="Receipt preview"
                            className="w-full rounded-lg border"
                            style={{ maxHeight: '200px', objectFit: 'cover' }}
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="absolute top-2 right-2"
                            onClick={removeImage}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground text-center">
                          Receipt image captured successfully
                        </p>
                      </div>
                    )}

                    {/* Receipt URL Field - Always visible */}
                    <div className="space-y-2">
                      <Label htmlFor="receiptUrl" className="text-sm font-medium text-foreground">
                        Or enter receipt URL
                      </Label>
                      <Input
                        id="receiptUrl"
                        placeholder="URL to receipt image"
                        {...form.register("receiptUrl")}
                        value={capturedImage ? '' : watchedValues.receiptUrl || ''}
                        disabled={!!capturedImage}
                      />
                      <p className="text-xs text-muted-foreground">
                        {capturedImage ? 'Using captured image instead' : 'Enter a URL to your receipt image (or upload/capture image - max 5MB)'}
                      </p>
                    </div>
                  </div>

                  {/* Summary */}
                  <div className="bg-muted rounded-lg p-4 space-y-2">
                    <h4 className="font-medium text-foreground">Summary</h4>
                    <div className="text-sm text-muted-foreground space-y-1">
                      <p><span className="font-medium">Title:</span> {watchedValues.title || "Not set"}</p>
                      <p><span className="font-medium">Amount:</span> £{watchedValues.amount || "0.00"}</p>
                      <p><span className="font-medium">Category:</span> {watchedValues.category || "Other"}</p>
                      <p><span className="font-medium">Date:</span> {watchedValues.date ? format(watchedValues.date, "PPP") : "Not set"}</p>
                    </div>
                  </div>
                </div>
              )}
            </form>
          </ScrollArea>

          {/* Footer Navigation */}
          <div className="px-6 py-4 border-t bg-muted flex justify-between items-center">
            <Button
              type="button"
              variant="outline"
              onClick={prevStep}
              disabled={currentStep === 0}
              className="flex items-center space-x-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </Button>

            {currentStep < steps.length - 1 ? (
              <Button
                type="button"
                onClick={nextStep}
                disabled={getCurrentStepErrors()}
                className="flex items-center space-x-2"
              >
                <span>Next</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  if (!isSubmitting) {
                    handleSubmit(handleFormSubmit)();
                  }
                }}
                disabled={isSubmitting}
                className={`flex items-center space-x-2 ${
                  isSubmitting 
                    ? "bg-muted cursor-not-allowed" 
                    : "bg-green-600 hover:bg-green-700"
                }`}
              >
                <span>{isSubmitting ? "Adding..." : "Add Expense"}</span>
                <DollarSign className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}