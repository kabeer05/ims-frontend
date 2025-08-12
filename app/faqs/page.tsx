"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectTrigger,
  SelectItem,
  SelectValue,
  SelectContent,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";

// Types
interface FAQ {
  id: number;
  question: string;
  answer: string;
  category_id: number;
}

interface Category {
  id: number;
  name: string;
}

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
}

export default function FAQPage() {
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [user, setUser] = useState<User | null>(null);
  const [form, setForm] = useState<Partial<FAQ>>({});
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [manageOpen, setManageOpen] = useState<Record<number, boolean>>({});
  const [deletingId, setDeletingId] = useState<number | null>(null);


  const isAdmin = user?.role === "1";

  // Fetch user
  useEffect(() => {
    axios
      .get("http://localhost:4000/user/me", { withCredentials: true })
      .then((res) => res.data.success && setUser(res.data.data))
      .catch(() => toast.error("Failed to fetch user."));
  }, []);

  // Fetch categories
  useEffect(() => {
    axios
      .get("/api/categories")
      .then((res) => {
        const data = res.data.data || [];
        setCategories(data);
        if (data.length > 0) setSelectedCategory(data[0].id.toString());
      })
      .catch(() => toast.error("Failed to fetch categories."));
  }, []);

  // Fetch FAQs for selected category
  useEffect(() => {
    if (!selectedCategory) return;
    setLoading(true);
    axios
      .get(`/api/faqs?category_id=${selectedCategory}`)
      .then((res) => setFaqs(res.data.data || []))
      .catch(() => toast.error("Failed to fetch FAQs."))
      .finally(() => setLoading(false));
  }, [selectedCategory]);

  const handleSaveFAQ = async () => {
    if (!form.question || !form.answer || !selectedCategory) {
      return toast.warning("Please fill all fields.");
    }

    setSubmitting(true);
    const method = isEditing ? "put" : "post";

    try {
      const res = await axios({
        method,
        url: "/api/admin/faqs",
        data: {
          ...form,
          category_id: Number(selectedCategory),
        },
        withCredentials: true,
      });

      const faq = res.data.data;
      setFaqs((prev) =>
        isEditing ? prev.map((f) => (f.id === faq.id ? faq : f)) : [faq, ...prev]
      );

      toast.success(`FAQ ${isEditing ? "updated" : "added"} successfully.`);
      setForm({});
      setIsEditing(false);
      setShowAddForm(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to save FAQ.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteFAQ = async (id: number) => {
  setDeletingId(id);
  try {
    await axios.delete("api/admin/faqs", {
      data: { id },
      withCredentials: true,
    });
    setFaqs((prev) => prev.filter((f) => f.id !== id));
    toast.success("FAQ deleted.");
  } catch (err: any) {
    toast.error(err?.response?.data?.message || "Failed to delete FAQ.");
  } finally {
    setDeletingId(null);
  }
};


  return (
    <div className="max-w-2xl mx-auto py-10 px-4 space-y-6">
      <h1 className="text-3xl font-bold text-center text-blue-800">Frequently Asked Questions</h1>

      <div>
        <Select
  value={selectedCategory}
  onValueChange={setSelectedCategory}
  disabled={loading || categories.length === 0}
>
  <SelectTrigger className="mt-2" disabled={loading || categories.length === 0}>
    <SelectValue placeholder="Select a category" />
  </SelectTrigger>

          <SelectContent>
            {categories.map((cat) => (
              <SelectItem key={cat.id} value={cat.id.toString()}>
                {cat.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
      ) : faqs.length === 0 ? (
        <p className="text-gray-500">No FAQs found for this category.</p>
      ) : (
        <div className="space-y-2">
          {faqs.map((faq) => (
            <Card
              key={faq.id}
              className="bg-white border border-gray-200 rounded-lg shadow-sm py-3 px-3 sm:px-4 sm:py-3"
            >
              <CardContent className="px-2 py-1 sm:px-3 sm:py-2">
                <details className="group">
                  <summary className="cursor-pointer font-semibold text-sm sm:text-base text-blue-700 hover:underline">
                    {faq.question}
                  </summary>
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <p className="mt-1 text-sm text-gray-600 leading-snug">
                      {faq.answer}
                    </p>

                    {isAdmin && (
                      <div className="mt-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-blue-600 hover:bg-blue-50"
                          onClick={() =>
                            setManageOpen((prev) => ({
                              ...prev,
                              [faq.id]: !prev[faq.id],
                            }))
                          }
                        >
                          {manageOpen[faq.id] ? "Hide" : "Manage"}
                        </Button>

                        <AnimatePresence>
                          {manageOpen[faq.id] && (
                            <motion.div
                              className="flex gap-3 mt-2"
                              initial={{ opacity: 0, y: -5 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -5 }}
                            >
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setForm(faq);
                                  setIsEditing(true);
                                  setShowAddForm(true);
                                }}
                              >
                                Edit
                              </Button>
                              <Button
  variant="destructive"
  size="sm"
  disabled={deletingId === faq.id}
  onClick={() => handleDeleteFAQ(faq.id)}
>
  {deletingId === faq.id ? "Deleting..." : "Delete"}
</Button>

                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                  </motion.div>
                </details>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {isAdmin && (
        <div className="pt-4 space-y-4 border-t mt-6">
          {!showAddForm ? (
            <Button
              onClick={() => {
                setShowAddForm(true);
                setForm({});
                setIsEditing(false);
              }}
              className="bg-blue-600 text-white"
            >
              + Add FAQ
            </Button>
          ) : (
            <div className="space-y-3">
              <h2 className="text-xl font-semibold">
                {isEditing ? "Edit FAQ" : "Add FAQ"}
              </h2>
              <Input
                placeholder="Question"
                value={form.question || ""}
                onChange={(e) => setForm({ ...form, question: e.target.value })}
              />
              <Textarea
                placeholder="Answer"
                value={form.answer || ""}
                onChange={(e) => setForm({ ...form, answer: e.target.value })}
              />
              <div className="flex gap-4">
                <Button
  onClick={handleSaveFAQ}
  disabled={submitting}
  className="bg-blue-600 text-white"
>
  {submitting
    ? isEditing
      ? "Updating..."
      : "Adding..."
    : isEditing
    ? "Update"
    : "Add"} FAQ
</Button>

                <Button
                  variant="outline"
                  onClick={() => {
                    setForm({});
                    setIsEditing(false);
                    setShowAddForm(false);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
