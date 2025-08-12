"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton"; // Or Spinner if you have it

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { toast } from "sonner";

export default function SubmitTicket() {
  const router = useRouter();

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [subCategoryLoading, setSubCategoryLoading] = useState(false);
  const [priorityLoading, setPriorityLoading] = useState(true);



  const [formData, setFormData] = useState({
    email: "",
    category: "",
    subCategory: "",
    priority: "",
    subject: "",
    description: "",
    attachment: [] as File[],
  });

  const [errors, setErrors] = useState<string | null>(null);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [subCategoryOptions, setSubCategoryOptions] = useState([]);
  const [priorityOptions, setPriorityOptions] = useState([]);


  useEffect(() => {
    const fetchInitialData = async () => {
      setIsLoading(true); // ✅ Start loading
      try {
        const [categoriesRes, prioritiesRes] = await Promise.all([
          
          axios.get("/api/categories"),
          axios.get("/api/priority"),
        ]);

        setCategoryOptions(categoriesRes.data?.data || []);
        setPriorityOptions(prioritiesRes.data?.data || []);
        setPriorityLoading(false);
      } catch (error) {
        toast.error("Failed to load categories or priorities");
        setPriorityLoading(false);
      }

      try {
        const userRes = await axios.get("/api/user/me", {
          withCredentials: true,
        });

        const email = userRes.data?.data?.email;
        if (email) {
          setIsLoggedIn(true);
          setFormData((prev) => ({
            ...prev,
            email,
          }));
        } else {
          toast.warning("Login to view all tickets");
        }
      } catch (err) {
        setIsLoggedIn(false);
      } finally {
        setIsLoading(false); // ✅ End loading
      }
    };

    fetchInitialData();
  }, []);




  const handleCategoryChange = async (value: string) => {
    setFormData({ ...formData, category: value, subCategory: "" });
    setSubCategoryLoading(true);
    try {
      const res = await axios.get(`/api/subcategory?category_id=${value}`);
      const data = res.data.data;
      setSubCategoryOptions(data);

      if (data.length === 0) {
        toast.info("No sub-categories found. Please choose another category.");
      }
    } catch (err) {
      console.error("Failed to fetch sub-categories", err);
      toast.error("Failed to fetch sub-categories");
    } finally {
      setSubCategoryLoading(false);
    }
  };


  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length > 2) {
      toast.warning("You can only upload up to 2 attachments.");
      return;
    }
    setFormData({ ...formData, attachment: files });
  };


  const resetForm = () => {
    setFormData({
      email: isLoggedIn ? formData.email : "",
      category: "",
      subCategory: "",
      priority: "",
      subject: "",
      description: "",
      attachment: [],
    });
    setSubCategoryOptions([]); // ✅ clear subcategory options
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);



    const {
      email,
      category,
      subCategory,
      priority,
      subject,
      description,
      attachment,
    } = formData;

    if (!email || !category || !subCategory || !priority || !subject || !description) {
      setErrors("All fields are required.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setIsSubmitting(true); // ✅ Move here


    try {
      const formDataToSend = new FormData();
      formDataToSend.append("email", email);
      formDataToSend.append("category_id", category);
      formDataToSend.append("sub_category_id", subCategory);
      formDataToSend.append("priority_id", priority);
      formDataToSend.append("status_id", "1");
      formDataToSend.append("subject", subject);
      formDataToSend.append("description", description);

      if (attachment.length > 0) {
        for (const file of attachment) {
          formDataToSend.append("attachments", file);
        }
      }

      const response = await fetch("/api/create", {
        method: "POST",
        body: formDataToSend,
      });

      const result = await response.json();

      if (response.ok) {
        toast.success("Ticket submitted successfully!");
        resetForm();

        if (!isLoggedIn) {
          toast.info("Login to track your tickets.");
        }

      } else {
        toast.error(result?.message || "Submission failed");
      }
    } catch (err) {
      console.error("Ticket submission failed:", err);
      toast.error("Submission failed");
    } finally {
      setIsSubmitting(false); // ✅ reset loader
    }
  };

  return (
    <div className="h-full min-h-screen flex items-center justify-center bg-gray-100 p-5">
      <Card className="w-full max-w-2xl shadow-xl rounded-xl bg-white">
        <CardHeader>
          <CardTitle className="text-celtic-blue text-xl text-center">
            Submit a Ticket
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            {errors && <p className="text-red-600 text-sm">{errors}</p>}

            <div>
  <Label>
    Requestor Email/Mobile <span className="text-red-500">*</span>
  </Label>
  <Input
    className="w-full mt-3"
    type="text"
    value={formData.email}
    placeholder={isLoggedIn ? "" : "Enter your email or mobile"}
    onChange={(e) =>
      !isLoggedIn &&
      setFormData({ ...formData, email: e.target.value })
    }
    disabled={isLoggedIn}
  />
</div>


            <div>
              <Label>
                Category <span className="text-red-500">*</span>
              </Label>
              {isLoading ? (
                <Skeleton className="h-10 w-full mt-3" />
              ) : (
                <Select onValueChange={handleCategoryChange} value={formData.category}>
                  <SelectTrigger className="w-full mt-3">
                    <SelectValue placeholder="Select Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categoryOptions.map((cat: any) => (
                      <SelectItem key={cat.id} value={cat.id.toString()}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {formData.category && (
              <div>
                <Label>
                  Sub-Category <span className="text-red-500">*</span>
                </Label>
                {subCategoryLoading ? (
                  <Skeleton className="h-10 w-full mt-3" />
                ) : (
                  <Select
                    value={formData.subCategory}
                    onValueChange={(value) =>
                      setFormData({ ...formData, subCategory: value })
                    }
                  >
                    <SelectTrigger className="w-full mt-3">
                      <SelectValue placeholder="Select Sub-Category" />
                    </SelectTrigger>
                    <SelectContent>
                      {subCategoryOptions.length === 0 ? (
                        <SelectItem disabled value="no-sub">
                          No Sub-Category Available
                        </SelectItem>

                      ) : (
                        subCategoryOptions.map((sub: any) => (
                          <SelectItem key={sub.id} value={sub.id.toString()}>
                            {sub.name}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                )}

              </div>
            )}

           <div>
  <Label>
    Priority <span className="text-red-500">*</span>
  </Label>
  {priorityLoading ? (
    <Skeleton className="h-10 w-full mt-3" />
  ) : (
    <Select
      value={formData.priority}
      onValueChange={(value) =>
        setFormData({ ...formData, priority: value })
      }
    >
      <SelectTrigger className="w-full mt-3">
        <SelectValue placeholder="Select Priority" />
      </SelectTrigger>
      <SelectContent>
        {priorityOptions.map((pri: any) => (
          <SelectItem key={pri.id} value={pri.id.toString()}>
            {pri.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )}
</div>


            <div>
              <Label>
                Subject <span className="text-red-500">*</span>
              </Label>
              <Input
                className="w-full mt-3"
                type="text"
                value={formData.subject}
                onChange={(e) =>
                  setFormData({ ...formData, subject: e.target.value })
                }
              />
            </div>

            <div>
              <Label>
                Description <span className="text-red-500">*</span>
              </Label>
              <Textarea
                className="w-full mt-3"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
              />
            </div>

            <div>
              <Label>Attachments (Max 2)</Label>
              <Input
                className="w-full mt-3"
                type="file"
                multiple
                onChange={handleFileChange}
                disabled={isSubmitting}
              />

              {formData.attachment.length > 0 && (
                <ul className="text-sm text-gray-600 mt-1 list-disc ml-5">
                  {formData.attachment.map((file, index) => (
                    <li key={index}>{file.name}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex justify-end gap-4 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/")}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-celtic-blue text-white hover:bg-blue-700"
                disabled={
                  isSubmitting ||
                  !formData.email ||
                  !formData.category ||
                  !formData.subCategory ||
                  !formData.priority ||
                  !formData.subject ||
                  !formData.description
                }
              >
                {isSubmitting ? "Submitting..." : "Submit"}
              </Button>

            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
