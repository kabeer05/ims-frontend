"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import axios from "axios";
import clsx from "clsx";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown } from "lucide-react";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

export default function NavigationBar() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState<"admin" | "resolver" | "user" | null>(null);

  const pathname = usePathname();
  const router = useRouter();

  const isActive = (path: string) => pathname === path;
  const isAdminOrResolver = userRole === "admin" || userRole === "resolver";

  useEffect(() => {
    const checkSession = async () => {
      try {
        const res = await axios.get(`${BACKEND_URL}/user/me`, {
          withCredentials: true,
        });

        const role = res.data?.data?.role;
        const mappedRole =
          role === "1" ? "admin" : role === "2" ? "resolver" : "user";

        setIsLoggedIn(true);
        setUserRole(mappedRole);
      } catch {
        setIsLoggedIn(false);
        setUserRole(null);
      }
    };

    checkSession();
  }, [pathname]);

  const handleLogout = async () => {
    try {
      await axios.post(
        `${BACKEND_URL}/user/auth/logout`,
        {},
        { withCredentials: true }
      );
      setIsLoggedIn(false);
      setUserRole(null);
      router.replace("/login");
    } catch {
      console.error("Logout failed");
    }
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 w-full h-[9vh] bg-celtic-blue flex items-center justify-between px-4 md:px-10 shadow-sm">
      <div className="text-white font-semibold text-sm md:text-lg">
        Incident Manager
      </div>

      <div className="flex items-center gap-3 md:gap-6">
        {isLoggedIn && (
          <Link
            href="/"
            className={clsx(
              "text-white text-[11px] md:text-sm hover:underline transition",
              isActive("/") && "underline underline-offset-4 font-medium"
            )}
          >
            Home
          </Link>
        )}

        <Link
          href="/submit-ticket"
          className={clsx(
            "text-white text-[11px] md:text-sm hover:underline transition",
            isActive("/submit-ticket") && "underline underline-offset-4 font-medium"
          )}
        >
          Submit Ticket
        </Link>

        {isLoggedIn && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className={clsx(
                  "flex items-center gap-1 text-white text-[11px] md:text-sm hover:underline transition",
                  (isActive("/my-tickets") || isActive("/assigned-tickets")) &&
                    "underline underline-offset-4 font-medium"
                )}
              >
                Tickets
                <ChevronDown className="w-4 h-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-white text-black min-w-[150px]">
              <DropdownMenuItem asChild>
                <Link href="/my-tickets" className="text-xs md:text-sm w-full">
                  My Tickets
                </Link>
              </DropdownMenuItem>
              {isAdminOrResolver && (
                <DropdownMenuItem asChild>
                  <Link href="/assigned-tickets" className="text-xs md:text-sm w-full">
                    Assigned Tickets
                  </Link>
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {isLoggedIn && isAdminOrResolver && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className={clsx(
                  "flex items-center gap-1 text-white text-[11px] md:text-sm hover:underline transition",
                  (isActive("/resolver-dashboard") || isActive("/admin/master")) &&
                    "underline underline-offset-4 font-medium"
                )}
              >
                Dashboard
                <ChevronDown className="w-4 h-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-white text-black min-w-[150px]">
              <DropdownMenuItem asChild>
                <Link href="/resolver-dashboard" className="text-xs md:text-sm w-full">
                  Analytics
                </Link>
              </DropdownMenuItem>
              {userRole === "admin" && (
                <DropdownMenuItem asChild>
                  <Link href="/admin/master" className="text-xs md:text-sm w-full">
                    Master
                  </Link>
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {!isLoggedIn ? (
          <Link
            href="/login"
            className="text-white text-[11px] md:text-sm hover:underline"
          >
            Login
          </Link>
        ) : (
          <button
            onClick={handleLogout}
            className="text-white text-[11px] md:text-sm hover:underline"
          >
            Logout
          </button>
        )}
      </div>
    </nav>
  );
}
