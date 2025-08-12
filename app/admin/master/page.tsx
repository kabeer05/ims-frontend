"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import axios from "axios";
import { Loader2 } from "lucide-react";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogClose } from "@/components/ui/dialog";

const sectionConfig = {
  status: { endpoint: "/api/admin/status", label: "Status" },
  priority: { endpoint: "/api/admin/priority", label: "Priority" },
  category: { endpoint: "/api/admin/categories", label: "Category" },
  subcategory: { endpoint: "/api/admin/subcategory", label: "Subcategory" },
  user: { endpoint: "/api/user", label: "User" },
};

type Section = keyof typeof sectionConfig;

export default function MastersPage() {
  const [activeSection, setActiveSection] = useState<Section>("status");
  const [dataMap, setDataMap] = useState<Record<string, any[]>>({});
  const [roles, setRoles] = useState<{ id: number; name: string }[]>([]);
  const [newValue, setNewValue] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [showEditUserModal, setShowEditUserModal] = useState(false);
  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [editedName, setEditedName] = useState("");
  const [editingUser, setEditingUser] = useState({ id: 0, name: "", email: "", role: "", category_id: "", sub_category_id: "" });
  const [newUser, setNewUser] = useState({ name: "", email: "", password: "", role: "", category_id: "", sub_category_id: "" });
  const [blacklistFilter, setBlacklistFilter] = useState<"all" | "blocked" | "active">("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [loadingIds, setLoadingIds] = useState<string[]>([]);
  const [userFormSubcategories, setUserFormSubcategories] = useState<any[]>([]);
 const [loadingStatus, setLoadingStatus] = useState<"" | "adding" | "deleting" | "updating" | "fetching">("");


 const fetchData = async () => {
  const config = sectionConfig[activeSection];
  const url =
    activeSection === "subcategory" && selectedCategoryId
      ? `${config.endpoint}?category_id=${selectedCategoryId}`
      : config.endpoint;

  try {
    setLoadingStatus("fetching");

    const {
      data: { data: list = [] },
    } = await axios.get(url, { withCredentials: true });

    setDataMap((prev) => ({ ...prev, [activeSection]: list }));

    // ✅ Show toast if no subcategories found
    if (activeSection === "subcategory" && selectedCategoryId && list.length === 0) {
      toast.info("No subcategories exist for the selected category");
    }
  } catch {
    toast.error("Failed to fetch data");
  } finally {
    setLoadingStatus("");
  }
};



  const fetchCategoriesAndSubcategories = async () => {
  try {
    setLoadingStatus("fetching");
    const { data: { data: categories = [] } } = await axios.get("/api/admin/categories", { withCredentials: true });
    const subcategories = (await Promise.all(
      categories.map((cat: { id: any }) =>
        axios.get(`/api/admin/subcategory?category_id=${cat.id}`, { withCredentials: true })
          .then(({ data: { data = [] } }) => data)
          .catch(() => [])
      )
    )).flat();
    setDataMap((prev) => ({ ...prev, category: categories, subcategory: subcategories }));
  } catch {
    toast.error("Failed to fetch categories/subcategories");
  } finally {
    setLoadingStatus("");
  }
};


  useEffect(() => {
    const loadData = async () => {
      if (activeSection === "subcategory" || activeSection === "user") await fetchCategoriesAndSubcategories();
      if (activeSection === "subcategory" && !selectedCategoryId) return setDataMap((prev) => ({ ...prev, subcategory: [] }));
      await fetchData();
    };
    loadData();
  }, [activeSection, selectedCategoryId]);

  useEffect(() => {
    const categoryId = showEditUserModal ? editingUser.category_id : newUser.category_id;
    if (!categoryId) return setUserFormSubcategories([]);
    axios.get(`/api/admin/subcategory?category_id=${categoryId}`, { withCredentials: true })
      .then(({ data: { data = [] } }) => setUserFormSubcategories(data))
      .catch(() => toast.error("Failed to fetch subcategories"));
  }, [newUser.category_id, editingUser.category_id, showEditUserModal]);

  useEffect(() => {
    axios.get("/api/admin/role", { withCredentials: true })
      .then(({ data: { data = [] } }) => setRoles(data))
      .catch(() => toast.error("Failed to load roles"));
  }, []);

  const handleEntryAction = async (action: "create" | "update" | "delete", payload: any) => {
  const config = sectionConfig[activeSection];
  try {
    setLoadingStatus(
      action === "create" ? "adding" : action === "update" ? "updating" : "deleting"
    );
    const res = await axios({
      method: { create: "post", update: "put", delete: "delete" }[action],
      url: config.endpoint,
      data: payload,
      withCredentials: true,
      headers: { "Content-Type": "application/json" },
    });
    toast.success(res.data.message || `${action.charAt(0).toUpperCase() + action.slice(1)}d successfully`);
    if (activeSection !== "user") await fetchData();
    return true;
  } catch {
    toast.error(`Failed to ${action} entry`);
    return false;
  } finally {
    setLoadingStatus("");
  }
};


  const createEntry = () => {
    if (!newValue.trim()) return;
    const body = activeSection === "subcategory" ? { name: newValue, category_id: selectedCategoryId } : { name: newValue };
    handleEntryAction("create", body).then(() => setNewValue(""));
  };

  const saveEdit = () => {
    if (!editedName.trim() || !editingItemId) return;
    const payload = activeSection === "subcategory" ? { id: editingItemId, name: editedName, category_id: selectedCategoryId } : { id: editingItemId, name: editedName };
    handleEntryAction("update", payload).then(() => { setEditingItemId(null); setEditedName(""); });
  };

  const deleteEntry = (id: number) => {
    if (!confirm(`Delete this ${sectionConfig[activeSection].label.toLowerCase()}?`)) return;
    handleEntryAction("delete", { id });
  };

  const handleUserAction = async (action: "create" | "update" | "delete" | "toggleBlacklist", payload: any, isBlacklist = false) => {
    try {
      const res = await axios({
        method: { create: "post", update: "put", delete: "delete", toggleBlacklist: "patch" }[action],
        url: "/api/user",
        data: payload,
        withCredentials: true,
        headers: { "Content-Type": "application/json" },
      });
      const { success, message } = res.data;
      if (success) {
        toast.success(message || (isBlacklist ? payload.blacklist ? "User unblocked" : "User blocked" : `${action.charAt(0).toUpperCase() + action.slice(1)}d user`));
        if (activeSection === "user") await fetchData();
        return true;
      }
      toast.error(message || `Failed to ${action} user`);
    } catch {
      toast.error(`Error ${action}ing user`);
    }
    return false;
  };

  const createUser = async () => {
    const roleName = roles.find((r) => String(r.id) === newUser.role)?.name?.toLowerCase();
    const payload: any = { name: newUser.name, email: newUser.email, password: newUser.password, role: Number(newUser.role) };
    if (["resolver", "admin"].includes(roleName ?? "")) {
      if (newUser.category_id) payload.category_id = Number(newUser.category_id);
      if (newUser.sub_category_id) payload.sub_category_id = Number(newUser.sub_category_id);
    }
    if (await handleUserAction("create", payload)) {
      setNewUser({ name: "", email: "", password: "", role: "", category_id: "", sub_category_id: "" });
      setShowAddUserModal(false);
    }
  };

  const updateUser = async () => {
    if (!editingUser.email.includes("@")) return toast.error("Invalid email format");
    const roleName = roles.find((r) => String(r.id) === editingUser.role)?.name?.toLowerCase();
    const payload: any = { id: editingUser.id, name: editingUser.name, email: editingUser.email, role: Number(editingUser.role) };
    if (["resolver", "admin"].includes(roleName ?? "")) {
      if (editingUser.category_id) payload.category_id = Number(editingUser.category_id);
      if (editingUser.sub_category_id) payload.sub_category_id = Number(editingUser.sub_category_id);
    }
    if (await handleUserAction("update", payload)) {
      setShowEditUserModal(false);
      setEditingUser({ id: 0, name: "", email: "", role: "", category_id: "", sub_category_id: "" });
    }
  };

  const toggleBlacklist = async (id: number, isBlacklisted: boolean) => {
    if (!confirm(`Are you sure to ${isBlacklisted ? "unblock" : "block"} this user?`)) return;
    setLoadingIds((prev) => [...prev, `${id}`]);
    await handleUserAction("toggleBlacklist", { id, blacklist: !isBlacklisted }, true);
    setLoadingIds((prev) => prev.filter((x) => x !== `${id}`));
  };

  const deleteUser = (id: number) => {
    if (!confirm("Delete this user?")) return;
    handleUserAction("delete", { id });
  };

  const startEditUser = (user: any) => {
    setEditingUser({
      id: user.id, name: user.name, email: user.email, role: String(user.role),
      category_id: user.category_id ? String(user.category_id) : "", sub_category_id: user.sub_category_id ? String(user.sub_category_id) : ""
    });
    setShowEditUserModal(true);
  };

  const filteredUsers = (dataMap.user || []).filter((u) =>
    (blacklistFilter === "blocked" ? u.blacklist : blacklistFilter === "active" ? !u.blacklist : true) &&
    (roleFilter === "all" || String(u.role) === roleFilter) &&
    (categoryFilter === "all" || String(u.category_id) === categoryFilter)
  );

  const isUserSection = activeSection === "user";
  const selectedRoleObj = roles.find((r) => String(r.id) === newUser.role);
  const selectedEditRoleObj = roles.find((r) => String(r.id) === editingUser.role);
  const showCategoryFields = ["resolver", "admin"].includes(selectedRoleObj?.name?.toLowerCase() ?? "");
  const showEditCategoryFields = ["resolver", "admin"].includes(selectedEditRoleObj?.name?.toLowerCase() ?? "");

  return (
    <div className="p-8">
      <h2 className="text-2xl font-bold mb-6">Masters Management</h2>
      <div className="flex gap-4 mb-6">
        {Object.keys(sectionConfig).map((key) => (
          <Button
  key={key}
  variant={activeSection === key ? "default" : "outline"}
  onClick={() => {
    setLoadingStatus("fetching"); // ⬅️ Show loader immediately
    setActiveSection(key as Section);
    setNewValue("");
    setSelectedCategoryId("");
    setRoleFilter("all");
    setCategoryFilter("all");
  }}
>
  {sectionConfig[key as Section].label}
</Button>

        ))}
      </div>
      {loadingStatus ? (
  <div className="flex flex-col items-center py-20 text-blue-600">
    <Loader2 className="animate-spin h-6 w-6 mb-2" />
    <p className="text-sm capitalize">{loadingStatus}...</p>
  </div>
) : (

  <>
      {activeSection === "subcategory" && (
        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">Select Category</label>
          <select value={selectedCategoryId} onChange={(e) => setSelectedCategoryId(e.target.value)} className="border rounded px-2 py-1">
            <option value="">-- Select --</option>
            {(dataMap.category || []).map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
          </select>
        </div>
      )}

      {!isUserSection ? (
        <>
          <div className="flex gap-2 mb-4">
            <Input placeholder={`New ${sectionConfig[activeSection].label} name`} value={newValue} onChange={(e) => setNewValue(e.target.value)} />
            <Button onClick={createEntry}>Add</Button>
          </div>
          <div className="mt-4 grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, max-content))" }}>
            {dataMap[activeSection]?.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-blue-200 bg-blue-50 shadow-sm hover:shadow-md transition-all text-sm">
                {editingItemId === item.id ? (
                  <>
                    <Input value={editedName} onChange={(e) => setEditedName(e.target.value)} className="text-sm w-full" />
                    <Button variant="ghost" size="icon" onClick={saveEdit} title="Save">✅</Button>
                    <Button variant="ghost" size="icon" onClick={() => { setEditingItemId(null); setEditedName(""); }} title="Cancel">❌</Button>
                  </>
                ) : (
                  <>
                    <span className="truncate text-blue-900 max-w-[180px]">{item.name}</span>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => { setEditingItemId(item.id); setEditedName(item.name); }} title="Edit">✏️</Button>
                      <Button variant="ghost" size="icon" onClick={() => deleteEntry(item.id)} title="Delete">🗑️</Button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <Dialog open={showAddUserModal} onOpenChange={setShowAddUserModal}>
            <DialogTrigger asChild>
              <Button size="sm" className="px-2 py-3 mb-5 text-sm">➕ Add User</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Add New User</DialogTitle></DialogHeader>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-4">
                <Input placeholder="Name" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} />
                <Input placeholder="Email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} />
                <Input placeholder="Password" type="password" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} />
                <select value={newUser.role} onChange={(e) => {
                  const roleId = e.target.value;
                  const roleName = roles.find((r) => String(r.id) === roleId)?.name || "";
                  setNewUser((prev) => ({ ...prev, role: roleId, category_id: ["admin", "resolver"].includes(roleName.toLowerCase()) ? prev.category_id : "", sub_category_id: ["admin", "resolver"].includes(roleName.toLowerCase()) ? prev.sub_category_id : "" }));
                }} className="border rounded px-2 py-1">
                  <option value="">Select Role</option>
                  {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
                </select>
                {showCategoryFields && (
                  <>
                    <select value={newUser.category_id} onChange={(e) => setNewUser({ ...newUser, category_id: e.target.value, sub_category_id: "" })} className="border rounded px-2 py-1">
                      <option value="">Select Category</option>
                      {(dataMap.category || []).map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                    </select>
                    <select value={newUser.sub_category_id} onChange={(e) => setNewUser({ ...newUser, sub_category_id: e.target.value })} className="border rounded px-2 py-1">
                      <option value="">Select SubCategory</option>
                      {userFormSubcategories.filter((sub) => String(sub.category_id) === String(newUser.category_id)).map((sub) => <option key={sub.id} value={sub.id}>{sub.name}</option>)}
                    </select>
                  </>
                )}
              </div>
              <div className="mt-4 flex justify-end gap-3">
                <DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose>
                <Button onClick={createUser}>✅ Submit</Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={showEditUserModal} onOpenChange={setShowEditUserModal}>
            <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Edit User</DialogTitle></DialogHeader>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-4">
                <Input placeholder="Name" value={editingUser.name} onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })} />
                <Input placeholder="Email" value={editingUser.email} onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })} />
                <select value={editingUser.role} onChange={(e) => {
                  const roleId = e.target.value;
                  const roleName = roles.find((r) => String(r.id) === roleId)?.name || "";
                  setEditingUser((prev) => ({ ...prev, role: roleId, category_id: ["admin", "resolver"].includes(roleName.toLowerCase()) ? prev.category_id : "", sub_category_id: ["admin", "resolver"].includes(roleName.toLowerCase()) ? prev.sub_category_id : "" }));
                }} className="border rounded px-2 py-1">
                  <option value="">Select Role</option>
                  {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
                </select>
                {showEditCategoryFields && (
                  <>
                    <select value={editingUser.category_id} onChange={(e) => setEditingUser({ ...editingUser, category_id: e.target.value, sub_category_id: "" })} className="border rounded px-2 py-1">
                      <option value="">Select Category</option>
                      {(dataMap.category || []).map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                    </select>
                    <select value={editingUser.sub_category_id} onChange={(e) => setEditingUser({ ...editingUser, sub_category_id: e.target.value })} className="border rounded px-2 py-1">
                      <option value="">Select SubCategory</option>
                      {userFormSubcategories.filter((sub) => String(sub.category_id) === String(editingUser.category_id)).map((sub) => <option key={sub.id} value={sub.id}>{sub.name}</option>)}
                    </select>
                  </>
                )}
              </div>
              <div className="mt-4 flex justify-end gap-3">
                <DialogClose asChild><Button variant="ghost" onClick={() => setEditingUser({ id: 0, name: "", email: "", role: "", category_id: "", sub_category_id: "" })}>Cancel</Button></DialogClose>
                <Button onClick={updateUser}>✅ Save</Button>
              </div>
            </DialogContent>
          </Dialog>

          {isUserSection && (
            <div className="mb-4 flex gap-4">
              <div>
                <label className="text-sm font-medium mr-2">Status:</label>
                <select className="border px-2 py-1 rounded" value={blacklistFilter} onChange={(e) => setBlacklistFilter(e.target.value as any)}>
                  <option value="all">All</option>
                  <option value="active">Active</option>
                  <option value="blocked">Blocked</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium mr-2">Role:</label>
                <select className="border px-2 py-1 rounded" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
                  <option value="all">All</option>
                  {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium mr-2">Category:</label>
                <select className="border px-2 py-1 rounded" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                  <option value="all">All</option>
                  {(dataMap.category || []).map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                </select>
              </div>
            </div>
          )}

          {isUserSection && (
            <div className="overflow-auto rounded-md border">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-100 text-left font-semibold">
                  <tr>
                    <th className="px-4 py-2">Name</th>
                    <th className="px-4 py-2">Email</th>
                    <th className="px-4 py-2">Role</th>
                    <th className="px-4 py-2">Category</th>
                    <th className="px-4 py-2">SubCategory</th>
                    <th className="px-4 py-2">Status</th>
                    <th className="px-4 py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="border-t">
                      <td className="px-4 py-2">{user.name}</td>
                      <td className="px-4 py-2">{user.email}</td>
                      <td className="px-4 py-2">{roles.find((r) => String(r.id) === String(user.role))?.name || user.role}</td>
                      <td className="px-4 py-2">{dataMap.category?.find((c) => String(c.id) === String(user.category_id))?.name || "-"}</td>
                      <td className="px-4 py-2">{dataMap.subcategory?.find((s) => String(s.id) === String(user.sub_category_id))?.name || "-"}</td>
                      <td className="px-4 py-2">{user.blacklist ? "Blocked" : "Active"}</td>
                      <td className="px-4 py-2 flex gap-2">
                        <Button size="icon" variant="ghost" onClick={() => startEditUser(user)} title="Edit">✏️</Button>
                        <Button size="icon" variant="ghost" onClick={() => deleteUser(user.id)} title="Delete">🗑️</Button>
                        <Button size="icon" variant="ghost" disabled={loadingIds.includes(`${user.id}`)} onClick={() => toggleBlacklist(user.id, user.blacklist)} title={user.blacklist ? "Unblock" : "Block"}>
                          {user.blacklist ? "✅" : "🚫"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
      </>
)}
    </div>
  );
}