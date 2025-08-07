import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Edit, Trash2, Camera, X } from "lucide-react";

const groupCreationSchema = z.object({
  name: z.string().min(2, "Group name must be at least 2 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  memberCount: z.number().min(1).max(20),
  vibe: z.enum(["Chill", "Energetic", "Creative", "Social", "Adventure"]),
  lookingFor: z.string().min(5, "Please describe who you're looking for"),
  interests: z.string().min(5, "Please list your interests"),
});

type GroupCreationData = z.infer<typeof groupCreationSchema>;

interface GroupCreationFormProps {
  onSuccess?: () => void;
}

export default function GroupCreationForm({ onSuccess }: GroupCreationFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<GroupCreationData>({
    resolver: zodResolver(groupCreationSchema),
    defaultValues: {
      name: "",
      description: "",
      memberCount: 4,
      vibe: "Chill",
      lookingFor: "",
      interests: "",
    },
  });

  const createGroupMutation = useMutation({
    mutationFn: async (data: GroupCreationData) => {
      let imageUrl = `https://images.unsplash.com/photo-${Date.now() % 10000000000000}?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=400`;
      
      // If user uploaded an image, convert to base64 data URL for demo purposes
      if (selectedImage) {
        imageUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.readAsDataURL(selectedImage);
        });
      }
      
      return await apiRequest("POST", "/api/groups", {
        name: data.name,
        description: data.description,
        memberCount: data.memberCount,
        vibe: data.vibe,
        interests: data.interests.split(",").map(i => i.trim()).filter(i => i.length > 0),
        lookingFor: data.lookingFor.split(",").map(i => i.trim()).filter(i => i.length > 0),
        imageUrl: imageUrl,
        isOnline: true,
        location: "City Center",
        distanceAway: 0,
      });
    },
    onSuccess: (data: any) => {
      const matchText = data.matchesFound > 0 
        ? `Found ${data.matchesFound} potential matches!` 
        : "Ready to find matches.";
      
      toast({
        title: "Group Created Successfully!",
        description: `${data.group.name} is now live. ${matchText}`,
      });
      
      queryClient.invalidateQueries({ queryKey: ["/api/groups"] });
      queryClient.invalidateQueries({ queryKey: ["/api/matches"] });
      form.reset();
      setSelectedImage(null);
      setImagePreview(null);
      onSuccess?.();
    },
    onError: (error: any) => {
      console.error("Group creation error:", error);
      toast({
        title: "Failed to Create Group",
        description: error?.message || "Please check the form and try again.",
        variant: "destructive"
      });
    }
  });

  const onSubmit = (data: GroupCreationData) => {
    console.log("Form submission data:", data);
    setIsSubmitting(true);
    createGroupMutation.mutate(data, {
      onSettled: () => {
        setIsSubmitting(false);
      }
    });
  };

  const validateAndProcessFile = (file: File) => {
    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File Type",
        description: "Please select an image file (JPG, PNG, etc.)",
        variant: "destructive"
      });
      return false;
    }
    
    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Please select an image smaller than 5MB",
        variant: "destructive"
      });
      return false;
    }
    
    setSelectedImage(file);
    
    // Create preview
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
    return true;
  };

  const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      validateAndProcessFile(file);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0];
    if (file) {
      validateAndProcessFile(file);
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  const removeImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const vibeOptions = [
    { value: "Chill", icon: "fas fa-coffee", color: "text-yellow-600" },
    { value: "Energetic", icon: "fas fa-bolt", color: "text-orange-600" },
    { value: "Creative", icon: "fas fa-palette", color: "text-purple-600" },
    { value: "Social", icon: "fas fa-users", color: "text-blue-600" },
    { value: "Adventure", icon: "fas fa-mountain", color: "text-green-600" },
  ];

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-sm p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Create Your Group</h2>
      
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Group Name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., Coffee Enthusiasts" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <Textarea 
                    placeholder="e.g., We're 4 guys looking for girls into rooftop drinks in SoHo."
                    className="min-h-[100px]"
                    {...field} 
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Photo Upload Section */}
          <div className="space-y-4">
            <label className="block text-sm font-medium text-gray-700">
              Group Photo
              <span className="text-gray-500 ml-1">(optional)</span>
            </label>
            
            {imagePreview ? (
              <div className="relative group">
                <img 
                  src={imagePreview} 
                  alt="Group preview" 
                  className="w-full h-48 object-cover rounded-lg border border-gray-300"
                />
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all duration-200 rounded-lg flex items-center justify-center">
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 space-x-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="bg-white text-gray-700 px-3 py-1 rounded-md text-sm font-medium hover:bg-gray-100 transition-colors flex items-center"
                    >
                      <Edit className="w-4 h-4 mr-1" />
                      Change
                    </button>
                    <button
                      type="button"
                      onClick={removeImage}
                      className="bg-red-500 text-white px-3 py-1 rounded-md text-sm font-medium hover:bg-red-600 transition-colors flex items-center"
                    >
                      <Trash2 className="w-4 h-4 mr-1" />
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div 
                className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary transition-colors cursor-pointer bg-gray-50 hover:bg-gray-100"
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="space-y-3">
                  <div className="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                    <Camera className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-base font-medium text-gray-900">Add photos of your group</p>
                    <p className="text-sm text-gray-500 mt-1">This helps other groups get to know you better</p>
                  </div>
                  <div className="flex items-center justify-center space-x-4 text-sm">
                    <span className="bg-primary text-white px-4 py-2 rounded-md font-medium hover:bg-primary/90 transition-colors">
                      Choose file
                    </span>
                    <span className="text-gray-400">or drag and drop</span>
                  </div>
                  <p className="text-xs text-gray-400">PNG, JPG, GIF up to 5MB</p>
                </div>
              </div>
            )}
            
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageSelect}
              className="hidden"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="memberCount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Group Size</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      min="1" 
                      max="20"
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="vibe"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Group Vibe</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select your vibe" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {vibeOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          <div className="flex items-center space-x-2">
                            <i className={`${option.icon} ${option.color}`}></i>
                            <span>{option.value}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="lookingFor"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Who You're Looking For</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="e.g., girls into rooftop drinks, coffee enthusiasts, adventure seekers"
                    {...field} 
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="interests"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Interests (comma-separated)</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="e.g., rooftop bars, drinks, nightlife, SoHo"
                    {...field} 
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button 
            type="submit" 
            className="w-full" 
            disabled={isSubmitting || createGroupMutation.isPending}
          >
            {isSubmitting || createGroupMutation.isPending ? (
              <>
                <i className="fas fa-spinner fa-spin mr-2"></i>
                Creating Group...
              </>
            ) : (
              <>
                <i className="fas fa-plus mr-2"></i>
                Create Group
              </>
            )}
          </Button>
        </form>
      </Form>
    </div>
  );
}