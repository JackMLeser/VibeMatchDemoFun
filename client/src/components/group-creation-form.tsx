import { useState } from "react";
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
      return await apiRequest("POST", "/api/groups", {
        name: data.name,
        description: data.description,
        memberCount: data.memberCount,
        vibe: data.vibe,
        interests: data.interests.split(",").map(i => i.trim()).filter(i => i.length > 0),
        lookingFor: data.lookingFor.split(",").map(i => i.trim()).filter(i => i.length > 0),
        imageUrl: `https://images.unsplash.com/photo-${Date.now() % 10000000000000}?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=400`,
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