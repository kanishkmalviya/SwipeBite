import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Loader } from '../../components/common/Loader';
import { useApp } from '../../context/AppContext';
import {
  adminService,
  type AdminAuditLogResponse,
  type AdminUserResponse,
} from '../../services/adminService';
import { handleApiError } from '../../services/api/apiErrorHandler';
import { formatDateTime } from '../../utils/formatters';

export function AdminProfilePage() {
  const { showToast } = useApp();
  const [profile, setProfile] = useState<AdminUserResponse | null>(null);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogResponse[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [p, logs] = await Promise.all([
        adminService.getAdminProfile(),
        adminService.getAuditLogs().catch(() => [] as AdminAuditLogResponse[]),
      ]);
      setProfile(p);
      setName(p.name);
      setEmail(p.email);
      setMobileNumber(p.mobileNumber);
      setAuditLogs(logs);
    } catch (err) {
      showToast('Failed to load admin profile', 'error', handleApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      const updated = await adminService.updateAdminProfile({ name, email, mobileNumber });
      setProfile(updated);
      showToast('Admin profile updated', 'success');
    } catch (err) {
      showToast('Update failed', 'error', handleApiError(err).message);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsChangingPassword(true);
    try {
      await adminService.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password updated successfully', 'success');
      void loadData();
    } catch (err) {
      showToast('Password change failed', 'error', handleApiError(err).message);
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
            <ShieldCheck className="h-6 w-6 text-brand-500" />
            Admin Profile &amp; Security
          </h1>
          <p className="text-sm text-slate-500">
            Manage your Super Admin profile, password, and review recent audit logs.
          </p>
        </div>

        {isLoading ? (
          <Loader label="Loading admin security settings..." />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <form
              onSubmit={handleSaveProfile}
              className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card space-y-4"
            >
              <h2 className="text-lg font-extrabold text-slate-900">Profile Details</h2>
              {profile && (
                <p className="text-xs text-slate-500">
                  Admin ID #{profile.id} • Role: {profile.role}
                </p>
              )}
              <Input
                label="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <Input
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Input
                label="Mobile Number"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                required
              />
              <Button type="submit" variant="primary" isLoading={isSavingProfile}>
                Save Profile
              </Button>
            </form>

            <form
              onSubmit={handleChangePassword}
              className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card space-y-4"
            >
              <h2 className="text-lg font-extrabold text-slate-900">Change Password</h2>
              <Input
                label="Current Password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
              <Input
                label="New Password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
              <Input
                label="Confirm New Password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
              <Button type="submit" variant="primary" isLoading={isChangingPassword}>
                Update Password
              </Button>
            </form>
          </div>
        )}

        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
          <h2 className="mb-4 text-lg font-extrabold text-slate-900">
            Recent Admin Audit Logs
          </h2>
          {auditLogs.length === 0 ? (
            <p className="text-sm text-slate-500">No audit events recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-bold text-slate-900">{log.action}</span>{' '}
                    <span className="text-slate-500">
                      ({log.targetEntityType} #{log.targetEntityId ?? '—'}) — {log.details}
                    </span>
                  </div>
                  <span className="text-slate-400">{formatDateTime(log.createdAt)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
