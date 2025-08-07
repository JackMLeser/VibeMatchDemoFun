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
import { Edit, Trash2, Camera, X, Plus, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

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
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [selectedLookingFor, setSelectedLookingFor] = useState<string[]>([]);
  const [customInterest, setCustomInterest] = useState("");
  const [customLookingFor, setCustomLookingFor] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<GroupCreationData>({
    resolver: zodResolver(groupCreationSchema.omit({ interests: true, lookingFor: true })),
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
        interests: selectedInterests,
        lookingFor: selectedLookingFor,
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
      setSelectedInterests([]);
      setSelectedLookingFor([]);
      setCustomInterest("");
      setCustomLookingFor("");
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
    console.log("Selected interests:", selectedInterests);
    console.log("Selected looking for:", selectedLookingFor);
    
    if (selectedInterests.length === 0) {
      toast({
        title: "Please select interests",
        description: "Choose at least one interest or add a custom one.",
        variant: "destructive"
      });
      return;
    }
    
    if (selectedLookingFor.length === 0) {
      toast({
        title: "Please select who you're looking for",
        description: "Choose at least one preference or add a custom one.",
        variant: "destructive"
      });
      return;
    }
    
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
    { value: "Chill", color: "text-yellow-600" },
    { value: "Energetic", color: "text-orange-600" },
    { value: "Creative", color: "text-purple-600" },
    { value: "Social", color: "text-blue-600" },
    { value: "Adventure", color: "text-green-600" },
  ];

  const predefinedInterests = [
    "Bars", "Nightlife", "Dancing", "Rooftop Venues", "Cocktails", "Music", 
    "Food & Dining", "Tacos", "Pizza", "Brunch", "Fine Dining", 
    "Outdoor Activities", "Sports", "Beach", "Hiking", "Photography",
    "Art & Culture", "Museums", "Theatre", "Live Music", "Festivals",
    "Fitness", "Yoga", "Running", "Gym", "Swimming",
    "Gaming", "Movies", "Comedy Shows", "Karaoke", "Pool/Billiards"
  ];

  const predefinedLookingFor = [
    "Fun Groups", "Party People", "Adventure Seekers", "Food Lovers",
    "Music Enthusiasts", "Creative Types", "Active People", "Chill Vibes",
    "Similar Age Group", "Local Residents", "Professionals", "Students",
    "Art Lovers", "Outdoor Enthusiasts", "Social Butterflies"
  ];

  const addCustomInterest = () => {
    if (customInterest.trim() && !selectedInterests.includes(customInterest.trim())) {
      setSelectedInterests([...selectedInterests, customInterest.trim()]);
      setCustomInterest("");
    }
  };

  const addCustomLookingFor = () => {
    if (customLookingFor.trim() && !selectedLookingFor.includes(customLookingFor.trim())) {
      setSelectedLookingFor([...selectedLookingFor, customLookingFor.trim()]);
      setCustomLookingFor("");
    }
  };

  const removeInterest = (interest: string) => {
    setSelectedInterests(selectedInterests.filter(i => i !== interest));
  };

  const removeLookingFor = (item: string) => {
    setSelectedLookingFor(selectedLookingFor.filter(i => i !== item));
  };

  const toggleInterest = (interest: string) => {
    if (selectedInterests.includes(interest)) {
      removeInterest(interest);
    } else {
      setSelectedInterests([...selectedInterests, interest]);
    }
  };

  const toggleLookingFor = (item: string) => {
    if (selectedLookingFor.includes(item)) {
      removeLookingFor(item);
    } else {
      setSelectedLookingFor([...selectedLookingFor, item]);
    }
  };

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
                            <span className={`${option.color}`}>●</span>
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

          {/* Interests Selection */}
          <div className="space-y-4">
            <FormLabel className="text-base font-medium">What are you interested in?</FormLabel>
            
            {/* Selected interests display */}
            {selectedInterests.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {selectedInterests.map((interest) => (
                  <Badge 
                    key={interest} 
                    variant="secondary" 
                    className="px-3 py-1 cursor-pointer hover:bg-red-100 hover:text-red-700 transition-colors"
                    onClick={() => removeInterest(interest)}
                  >
                    {interest}
                    <X className="w-3 h-3 ml-1" />
                  </Badge>
                ))}
              </div>
            )}
            
            {/* Predefined interests grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 max-h-48 overflow-y-auto border rounded-lg p-4 bg-gray-50">
              {predefinedInterests.map((interest) => (
                <button
                  key={interest}
                  type="button"
                  onClick={() => toggleInterest(interest)}
                  className={`text-sm px-3 py-2 rounded-md border transition-colors ${
                    selectedInterests.includes(interest)
                      ? 'bg-primary text-white border-primary'
                      : 'bg-white text-gray-700 border-gray-300 hover:border-primary hover:bg-primary/5'
                  }`}
                >
                  {interest}
                </button>
              ))}
            </div>
            
            {/* Custom interest input */}
            <div className="flex gap-2">
              <Input
                placeholder="Add your own interest..."
                value={customInterest}
                onChange={(e) => setCustomInterest(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomInterest())}
              />
              <Button 
                type="button" 
                onClick={addCustomInterest}
                size="sm"
                disabled={!customInterest.trim()}
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Looking For Selection */}
          <div className="space-y-4">
            <FormLabel className="text-base font-medium">Who are you looking to meet?</FormLabel>
            
            {/* Selected looking for display */}
            {selectedLookingFor.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {selectedLookingFor.map((item) => (
                  <Badge 
                    key={item} 
                    variant="secondary" 
                    className="px-3 py-1 cursor-pointer hover:bg-red-100 hover:text-red-700 transition-colors"
                    onClick={() => removeLookingFor(item)}
                  >
                    {item}
                    <X className="w-3 h-3 ml-1" />
                  </Badge>
                ))}
              </div>
            )}
            
            {/* Predefined looking for grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-48 overflow-y-auto border rounded-lg p-4 bg-gray-50">
              {predefinedLookingFor.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleLookingFor(item)}
                  className={`text-sm px-3 py-2 rounded-md border transition-colors ${
                    selectedLookingFor.includes(item)
                      ? 'bg-primary text-white border-primary'
                      : 'bg-white text-gray-700 border-gray-300 hover:border-primary hover:bg-primary/5'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
            
            {/* Custom looking for input */}
            <div className="flex gap-2">
              <Input
                placeholder="Add your own preference..."
                value={customLookingFor}
                onChange={(e) => setCustomLookingFor(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomLookingFor())}
              />
              <Button 
                type="button" 
                onClick={addCustomLookingFor}
                size="sm"
                disabled={!customLookingFor.trim()}
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <Button 
            type="submit" 
            className="w-full" 
            disabled={isSubmitting || createGroupMutation.isPending}
          >
            {isSubmitting || createGroupMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Creating Group...
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 mr-2" />
                Create Group
              </>
            )}
          </Button>
        </form>
      </Form>
    </div>
  );
}