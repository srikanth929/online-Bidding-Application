import React, { useState, useEffect } from "react";
import { User, Shield, KeyRound, MapPin, Phone } from "lucide-react";
import { authApi } from "../lib/api.ts";

interface ProfileViewProps {
  currentUser: any;
  onNotify: (text: string, type: "success" | "error" | "info") => void;
  onUserUpdate: (updatedUser: any) => void;
}

export default function ProfileView({ currentUser, onNotify, onUserUpdate }: ProfileViewProps) {
  const [profileForm, setProfileForm] = useState({
    full_name: "",
    mobile: "",
    address: ""
  });

  const [passwordForm, setPasswordForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: ""
  });

  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isChangingPass, setIsChangingPass] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setProfileForm({
        full_name: currentUser.full_name || "",
        mobile: currentUser.mobile || "",
        address: currentUser.address || ""
      });
    }
  }, [currentUser]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      const response = await authApi.updateProfile(profileForm);
      onUserUpdate(response.user);
      onNotify("Your profile coordinates have been saved successfully.", "success");
    } catch (err: any) {
      onNotify(err.message || "Failed to update profile.", "error");
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      onNotify("Passwords do not match. Please verify your typing.", "error");
      return;
    }

    setIsChangingPass(true);
    try {
      await authApi.changePassword({
        oldPassword: passwordForm.oldPassword,
        newPassword: passwordForm.newPassword
      });
      onNotify("Your security credentials have been rotated successfully.", "success");
      setPasswordForm({ oldPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err: any) {
      onNotify(err.message || "Incorrect old password.", "error");
    } finally {
      setIsChangingPass(false);
    }
  };

  if (!currentUser) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="profile-container">
      {/* Overview Intro Grid */}
      <div className="lg:col-span-4 space-y-6">
        <div className="bg-slate-950 border border-slate-900 rounded-2xl p-6 text-center space-y-4" id="profile-avatar-card">
          <div className="w-16 h-16 bg-gradient-to-br from-amber-500 to-yellow-600 rounded-full flex items-center justify-center text-slate-950 font-sans font-bold text-xl mx-auto shadow-md">
            {currentUser.full_name.charAt(0)}
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100">{currentUser.full_name}</h2>
            <p className="text-xxs font-mono text-slate-500 mt-0.5">{currentUser.email}</p>
          </div>
          <div className="h-px bg-slate-900"></div>
          <div className="flex items-center justify-center gap-2">
            <span className="text-4xs font-mono uppercase font-bold tracking-widest px-2.5 py-1 rounded-md bg-slate-900 text-slate-400 border border-slate-800">
              Role: {currentUser.role}
            </span>
            <span className="text-4xs font-mono uppercase font-bold tracking-widest px-2.5 py-1 rounded-md bg-emerald-950/20 text-emerald-400 border border-emerald-900/40">
              {currentUser.status}
            </span>
          </div>
        </div>

        <div className="bg-slate-950 border border-slate-900 rounded-2xl p-5 space-y-3" id="security-assurance">
          <h3 className="text-xs font-semibold uppercase tracking-wider font-mono text-slate-400 flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-slate-500" />
            Security & Shipping Guarantee
          </h3>
          <p className="text-xxs text-slate-500 leading-relaxed font-mono">
            All user data is fully encrypted with standard guidelines. Be sure to keep your physical address updated so that any completed auction winning assets can be dispatched to your coordinates without delay.
          </p>
        </div>
      </div>

      {/* Forms Section (8 cols) */}
      <div className="lg:col-span-8 space-y-6" id="profile-forms-grid">
        {/* Update Profile Form */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-5" id="form-profile-details">
          <h3 className="text-sm font-bold text-slate-100 font-sans tracking-tight flex items-center gap-1.5">
            <User className="text-amber-500 w-4 h-4" />
            Shipping Coordinates & Contact Info
          </h3>

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div>
              <label className="text-4xs uppercase tracking-widest font-mono text-slate-400 block mb-1">Full Name</label>
              <input
                type="text"
                required
                value={profileForm.full_name}
                onChange={(e) => setProfileForm((p) => ({ ...p, full_name: e.target.value }))}
                className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 text-slate-200 rounded-xl p-2.5 text-xs outline-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-4xs uppercase tracking-widest font-mono text-slate-400 block mb-1">Mobile Contact</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-3 w-3.5 h-3.5 text-slate-500" />
                  <input
                    type="tel"
                    required
                    value={profileForm.mobile}
                    onChange={(e) => setProfileForm((p) => ({ ...p, mobile: e.target.value }))}
                    className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 text-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs font-mono outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-4xs uppercase tracking-widest font-mono text-slate-400 block mb-1">Account Email (Static)</label>
                <input
                  type="text"
                  disabled
                  value={currentUser.email}
                  className="w-full bg-slate-900 border border-slate-800 text-slate-500 rounded-xl p-2.5 text-xs font-mono outline-none cursor-not-allowed opacity-60"
                />
              </div>
            </div>

            <div>
              <label className="text-4xs uppercase tracking-widest font-mono text-slate-400 block mb-1">Physical Shipping Address</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                <textarea
                  required
                  rows={3}
                  value={profileForm.address}
                  onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 text-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs outline-none leading-relaxed"
                />
              </div>
            </div>

            <div className="flex justify-end pt-3">
              <button
                type="submit"
                disabled={isSavingProfile}
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-5 py-2.5 rounded-xl text-xs transition-colors shadow-md cursor-pointer"
                id="btn-save-profile"
              >
                {isSavingProfile ? "Saving..." : "Update Coordinates"}
              </button>
            </div>
          </form>
        </div>

        {/* Change Password Form */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-5" id="form-password-details">
          <h3 className="text-sm font-bold text-slate-100 font-sans tracking-tight flex items-center gap-1.5">
            <KeyRound className="text-amber-500 w-4 h-4" />
            Security & Password Rotation
          </h3>

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="text-4xs uppercase tracking-widest font-mono text-slate-400 block mb-1">Current Password</label>
              <input
                type="password"
                required
                value={passwordForm.oldPassword}
                onChange={(e) => setPasswordForm((p) => ({ ...p, oldPassword: e.target.value }))}
                className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 text-slate-200 rounded-xl p-2.5 text-xs outline-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-4xs uppercase tracking-widest font-mono text-slate-400 block mb-1">New Password</label>
                <input
                  type="password"
                  required
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 text-slate-200 rounded-xl p-2.5 text-xs outline-none"
                />
              </div>

              <div>
                <label className="text-4xs uppercase tracking-widest font-mono text-slate-400 block mb-1">Confirm New Password</label>
                <input
                  type="password"
                  required
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 text-slate-200 rounded-xl p-2.5 text-xs outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end pt-3">
              <button
                type="submit"
                disabled={isChangingPass}
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-5 py-2.5 rounded-xl text-xs transition-colors shadow-md cursor-pointer"
                id="btn-save-password"
              >
                {isChangingPass ? "Rotating..." : "Rotate Credentials"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
