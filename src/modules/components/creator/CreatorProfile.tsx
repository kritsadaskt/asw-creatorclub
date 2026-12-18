import { useState, useEffect, useMemo, useRef, type ChangeEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, Camera, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../shared/Button';
import { Input } from '../shared/Input';
import { CreatorProfile as CreatorProfileType } from '../../types';
import {
  CREATOR_PROFILE_UPDATED_EVENT,
  getCreatorById,
  getCreatorEventParticipation,
  getEventBySlug,
  saveCreator,
  uploadCreatorProfileImage,
} from '../../utils/storage';
import { getProfileImageUrl } from '../../utils/profileImage';
import { AffiliateGenerator } from './AffiliateGenerator';
import { CreatorAffiliatePerformanceStats } from '../shared/CreatorAffiliatePerformanceStats';
import { supabase } from '../../utils/supabase';
import { hashPassword, validatePassword, validatePasswordConfirm } from '../../utils/password';
import Select from 'react-select';
import SocialAccounts from '../layout/SocialAccounts';
import { FaArrowLeft, FaCopy, FaEdit, FaSave, FaUndo } from 'react-icons/fa';

function formatBudget(value: number | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '';
  return Math.trunc(value).toLocaleString('en-US');
}

function parseBudget(value: string): number | undefined {
  const digits = value.replace(/\D/g, '');
  if (!digits) return undefined;
  const numeric = parseInt(digits, 10);
  return Number.isFinite(numeric) ? numeric : undefined;
}
import {
  findDistrictByNameTh,
  findProvinceByNameTh,
  getDistrictOptionsByProvinceId,
  getPostalCodeForSubDistrict,
  getProvinceOptions,
  getSubDistrictOptionsByDistrictId,
} from '@/lib/thai-province-data';
import {
  BOOTCAMP_EVENT_SLUG,
  BOOTCAMP_MISSION_ENABLED,
  BOOTCAMP_MISSION_PATH,
} from '../event/bootcamp-survey';
import { stripHtmlTags } from '../../utils/strip-html-tags';
import { lineIdError, normalizeLineId } from '../../utils/line-id';

interface CreatorProfileProps {
  creatorId: string;
}

type CategorySelectOption = { value: string; label: string };
type AddressSelectOption = { value: string; label: string };

export function CreatorProfile({ creatorId }: CreatorProfileProps) {
  const searchParams = useSearchParams();
  const [profile, setProfile] = useState<CreatorProfileType | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSocialSubmitErrors, setShowSocialSubmitErrors] = useState(false);
  const socialFormValidRef = useRef(true);
  const [profileImageError, setProfileImageError] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'affiliate'>('affiliate');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [categoryOptions, setCategoryOptions] = useState<CategorySelectOption[]>([]);
  const profileImageInputRef = useRef<HTMLInputElement>(null);
  const addressSectionRef = useRef<HTMLHeadingElement | null>(null);
  const [bootcampMissionBannerTitle, setBootcampMissionBannerTitle] = useState<string | null>(null);

  const provinceOptions = useMemo(() => getProvinceOptions(), []);

  const selectedProvince = useMemo(
    () => findProvinceByNameTh(profile?.addressProvince),
    [profile?.addressProvince],
  );

  const districtOptions = useMemo(
    () => (selectedProvince ? getDistrictOptionsByProvinceId(selectedProvince.id) : []),
    [selectedProvince],
  );

  const selectedDistrict = useMemo(
    () => findDistrictByNameTh(profile?.addressDistrict, selectedProvince?.id),
    [profile?.addressDistrict, selectedProvince?.id],
  );

  const subDistrictOptions = useMemo(
    () => (selectedDistrict ? getSubDistrictOptionsByDistrictId(selectedDistrict.id) : []),
    [selectedDistrict],
  );

  useEffect(() => {
    loadProfile();
  }, [creatorId]);

  useEffect(() => {
    const loadCategoryOptions = async () => {
      try {
        const { data, error } = await supabase
          .from('creator_categories')
          .select('id,th_label,en_label,order')
          .eq('is_active', true)
          .order('order', { ascending: true, nullsFirst: false })
          .order('id', { ascending: true });

        if (error) {
          throw error;
        }

        const nextOptions = (data || [])
          .map((row) => {
            const label = (row.th_label || row.en_label || '').trim();
            return label ? { value: String(row.id), label } : null;
          })
          .filter((opt): opt is CategorySelectOption => opt !== null);
        setCategoryOptions(nextOptions);
      } catch (error) {
        console.error('Error loading category options:', error);
      }
    };

    void loadCategoryOptions();
  }, []);

  useEffect(() => {
    const edit = searchParams.get('edit');
    if (edit !== 'address' && edit !== '1') return;
    setActiveTab('profile');
    setIsEditing(true);
    const timer = window.setTimeout(() => {
      addressSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchParams]);

  useEffect(() => {
    if (!BOOTCAMP_MISSION_ENABLED || !creatorId) {
      setBootcampMissionBannerTitle(null);
      return;
    }

    let cancelled = false;
    const loadBootcampBanner = async () => {
      try {
        const event = await getEventBySlug(BOOTCAMP_EVENT_SLUG, { includeInactive: true });
        if (!event || cancelled) {
          if (!cancelled) setBootcampMissionBannerTitle(null);
          return;
        }
        const participation = await getCreatorEventParticipation(event.id, creatorId);
        if (cancelled) return;
        if (!participation?.isShowup) {
          setBootcampMissionBannerTitle(null);
          return;
        }
        setBootcampMissionBannerTitle(
          stripHtmlTags(event.name) || 'Creators Bootcamp Mission',
        );
      } catch (error) {
        console.error('Error loading bootcamp mission banner:', error);
        if (!cancelled) setBootcampMissionBannerTitle(null);
      }
    };

    void loadBootcampBanner();
    return () => {
      cancelled = true;
    };
  }, [creatorId]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const creator = await getCreatorById(creatorId);
      if (creator) {
        setProfile(creator);
        setProfileImageError(false);
      } else {
        toast.error('ไม่พบข้อมูลโปรไฟล์');
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      toast.error('ไม่สามารถโหลดข้อมูลได้');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!profile) return;

    if (!socialFormValidRef.current) {
      setShowSocialSubmitErrors(true);
      toast.error('กรุณาตรวจสอบลิงก์โซเชียลมีเดีย');
      return;
    }

    const invalidLineId = lineIdError(profile.lineId);
    if (invalidLineId) {
      toast.error(invalidLineId);
      return;
    }

    try {
      setSaving(true);
      const nextProfile = {
        ...profile,
        lineId: normalizeLineId(profile.lineId) || undefined,
      };
      await saveCreator(nextProfile);
      setProfile(nextProfile);
      setIsEditing(false);
      setShowSocialSubmitErrors(false);
      toast.success('บันทึกข้อมูลสำเร็จ!');
    } catch (error) {
      console.error('Error saving profile:', error);
      toast.error('ไม่สามารถบันทึกข้อมูลได้');
    } finally {
      setSaving(false);
    }
  };

  const handleSetPassword = async () => {
    if (!profile) return;

    const { isValid, error } = validatePassword(newPassword);
    if (!isValid) {
      toast.error(error || 'รหัสผ่านไม่ถูกต้อง');
      return;
    }

    const confirm = validatePasswordConfirm(newPassword, confirmPassword);
    if (!confirm.isValid) {
      toast.error(confirm.error || 'รหัสผ่านไม่ตรงกัน');
      return;
    }

    try {
      setPasswordSaving(true);
      const passwordHash = await hashPassword(newPassword);

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ password_hash: passwordHash })
        .eq('id', profile.id);

      if (updateError) {
        console.error('Error setting password:', updateError);
        toast.error('ไม่สามารถตั้งรหัสผ่านได้');
        return;
      }

      setProfile({ ...profile, passwordHash });
      setNewPassword('');
      setConfirmPassword('');
      toast.success('ตั้งรหัสผ่านสำเร็จ! คุณสามารถเข้าสู่ระบบด้วยอีเมลและรหัสผ่านได้แล้ว');
    } catch (err) {
      console.error('Error setting password:', err);
      toast.error('ไม่สามารถตั้งรหัสผ่านได้');
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleProfileImageFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !profile) return;

    try {
      setImageUploading(true);
      const publicUrl = await uploadCreatorProfileImage(file, profile.id);
      const updated = { ...profile, profileImage: publicUrl };
      setProfile(updated);
      setProfileImageError(false);
      await saveCreator(updated);
      toast.success('อัปโหลดรูปโปรไฟล์สำเร็จ');
      window.dispatchEvent(new CustomEvent(CREATOR_PROFILE_UPDATED_EVENT));
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      if (message === 'CREATOR_PROFILE_IMAGE_TOO_LARGE') {
        toast.error('ไฟล์รูปใหญ่เกินไป (สูงสุด 5 MB)');
      } else if (message === 'CREATOR_PROFILE_IMAGE_INVALID_TYPE') {
        toast.error('รองรับเฉพาะไฟล์รูป JPEG, PNG, WebP หรือ GIF');
      } else {
        console.error('Error uploading profile image:', err);
        toast.error('อัปโหลดรูปไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
      }
    } finally {
      setImageUploading(false);
    }
  };

  if (loading || !profile) {
    return <div className="p-8 text-center">กำลังโหลด...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-7 md:py-12">
      <div className="mb-6">
        <h2 className='text-neutral-800 md:text-3xl text-2xl font-medium mb-1'>
          {profile.name} {profile.lastName}
        </h2>
      </div>

      {bootcampMissionBannerTitle ? (
        <Link
          href={BOOTCAMP_MISSION_PATH}
          className="group relative mb-6 block w-full overflow-hidden rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <div className="relative flex min-h-[148px] w-full items-center overflow-hidden bg-[#0a2d71] px-5 py-6 sm:min-h-[168px] sm:px-8 md:min-h-[188px] md:px-10">
            {/* Right-side image */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 right-0 w-[78%] sm:w-[68%] md:w-[58%]"
              style={{
                backgroundImage:
                  'url(https://assetwise.co.th/wp-content/uploads/2026/09/bootcamp-banner-no-text-expanded.webp)',
                backgroundPosition: 'right center',
                backgroundRepeat: 'no-repeat',
                backgroundSize: 'cover',
              }}
            />
            {/* Fade from left over image */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,#0a2d71_0%,#0a2d71_28%,rgba(10,45,113,0.88)_48%,rgba(10,45,113,0.35)_72%,transparent_100%)]"
            />
            {/* Subtle grain */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-[0.22] mix-blend-overlay"
              style={{
                backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(
                  `<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(#n)' opacity='0.6'/></svg>`,
                )}")`,
                backgroundRepeat: 'repeat',
                backgroundSize: '140px 140px',
              }}
            />

            <div className="relative z-10 flex max-w-md flex-col items-start gap-4 text-left">
              <div className="space-y-1.5">
                <p className="text-lg font-medium leading-snug tracking-tight text-white sm:text-xl md:text-2xl">
                  {bootcampMissionBannerTitle}
                </p>
                <p className="text-[13px] text-white/80 sm:text-sm">
                  ทำภารกิจครบ รับ <span className="font-semibold text-orange-500">Ulanzi SK26</span>
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#0a1628] shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] transition-transform group-hover:scale-[1.03]">
                ไปทำภารกิจ
                <ArrowRight className="h-4 w-4" />
              </span>
            </div>
          </div>
        </Link>
      ) : null}

      <div className="bg-white rounded-lg shadow-sm border border-border px-4 py-6 md:px-10 md:py-12 flex flex-col md:flex-row gap-8">
        {/* Sidebar */}
        <aside className="w-full md:w-64 md:border-r border-border md:pr-6 flex flex-col items-center gap-6">
          <div className="relative group w-48 h-48 shrink-0 rounded-full border-4 border-primary/20 overflow-hidden">
            {getProfileImageUrl(profile) && !profileImageError ? (
              <img
                src={getProfileImageUrl(profile)}
                alt="Profile Image"
                className={`h-full w-full object-cover transition-all duration-200 ${
                  isEditing ? 'group-hover:blur-[2px] group-hover:brightness-75' : ''
                }`}
                onError={() => setProfileImageError(true)}
              />
            ) : (
              <div
                className={`flex h-full w-full items-center justify-center bg-primary/10 text-primary text-4xl font-medium transition-all duration-200 ${
                  isEditing ? 'group-hover:blur-[2px] group-hover:brightness-75' : ''
                }`}
              >
                {profile.name ? profile.name.charAt(0).toUpperCase() : '?'}
              </div>
            )}

            <input
              ref={profileImageInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
              className="sr-only"
              aria-label="เลือกรูปโปรไฟล์"
              tabIndex={-1}
              onChange={handleProfileImageFileChange}
            />
            <button
              type="button"
              disabled={imageUploading || !isEditing}
              onClick={() => {
                if (!isEditing) return;
                profileImageInputRef.current?.click();
              }}
              aria-label={imageUploading ? 'กำลังอัปโหลดรูปโปรไฟล์' : 'เปลี่ยนรูปโปรไฟล์'}
              className={`absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 rounded-full px-3 text-center text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition-all duration-200 border border-white/25 bg-black/35 backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                imageUploading
                  ? 'opacity-100 cursor-wait'
                  : !isEditing
                    ? 'opacity-0 pointer-events-none'
                    : 'cursor-pointer opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
              }`}
            >
              {imageUploading ? (
                <>
                  <Loader2 className="h-6 w-6 animate-spin opacity-95" aria-hidden />
                  <span className="leading-tight drop-shadow-sm">กำลังอัปโหลด...</span>
                </>
              ) : (
                <>
                  <Camera className="h-6 w-6 opacity-95 drop-shadow-sm" aria-hidden />
                  <span className="leading-tight drop-shadow-sm">เปลี่ยนรูปโปรไฟล์</span>
                </>
              )}
            </button>
          </div>

          <nav className="w-full space-y-2">
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`w-full text-left px-4 py-2.5 rounded-lg font-medium cursor-pointer ${
                activeTab === 'profile'
                  ? 'bg-primary/5 text-primary'
                  : 'text-muted-foreground hover:bg-primary/5 hover:text-primary transition-colors'
              }`}
            >
              Profile
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('affiliate')}
              className={`w-full text-left px-4 py-2.5 rounded-lg font-medium cursor-pointer ${
                activeTab === 'affiliate'
                  ? 'bg-primary/5 text-primary'
                  : 'text-muted-foreground hover:bg-primary/5 hover:text-primary transition-colors'
              }`}
            >
              Affiliate
            </button>
            <a href='/creatorclub/' className='w-full text-left px-4 py-2.5 rounded-lg font-medium cursor-pointer flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors'>
              <FaArrowLeft className="w-4 h-4" />
              กลับไปหน้าหลัก
            </a>
          </nav>

          <p className="text-muted-foreground text-sm">ช่องทางติดต่อ</p>
          <div className="grid grid-cols-2 gap-2">
            <a href='https://lin.ee/ukTO0FG' target='_blank' className='w-full text-left p-2 text-xs rounded font-medium cursor-pointer bg-green-600 md:hover:bg-green-700 text-white flex items-center justify-center'>
              Line OA
            </a>
            <a href='https://line.me/ti/g2/5x4meOiM_5Ye8rHJlKs3flrchJ6-Bm1AuT9myg?utm_source=invitation&utm_medium=link_copy&utm_campaign=default' target='_blank' className='w-full text-left p-2 text-xs rounded font-medium cursor-pointer bg-green-600 md:hover:bg-green-700 text-white flex items-center justify-center'>
              Open Chat
            </a>
          </div>
          <small className="text-muted-foreground text-xs">
            <span className='text-destructive'>*</span>เข้า Open Chat ครั้งแรก ใช้รหัส <span className="font-bold">ASW2026</span></small>

          <hr className="my-2 border-border w-full" />

          <small className="text-muted-foreground text-sm">version : {process.env.NEXT_PUBLIC_APP_VERSION}</small>  
        </aside>

        {/* Main content */}
        <div className="flex-1 space-y-6">
          {activeTab === 'profile' ? (
            <>
              {/* Basic Info */}
              <div className="flex justify-end gap-3">
                {isEditing ? (
                  <>
                    <button className='flex cursor-pointer items-center gap-2 bg-transparent border-2 border-red-500 hover:bg-red-500 hover:text-white text-red-500 px-4 py-2 rounded-lg' onClick={() => setIsEditing(false)}>
                      <FaUndo className="w-4 h-4" />
                      ยกเลิก
                    </button>
                    <button className='flex cursor-pointer items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg' onClick={handleSave} disabled={saving}>
                      <FaSave className="w-4 h-4" />
                      {saving ? 'กำลังบันทึก...' : 'บันทึก'}
                    </button>
                  </>
                ) : (
                  <button className='flex cursor-pointer items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg' onClick={() => setIsEditing(true)}>
                    <FaEdit className="w-4 h-4" />
                    แก้ไข
                  </button>
                )}
              </div>
              <div className="space-y-4">
                <h3 className="text-primary font-bold">ข้อมูลพื้นฐาน</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
                  <Input
                    label="ชื่อ"
                    value={profile.name}
                    onChange={(value) => setProfile({ ...profile, name: value })}
                    disabled={!isEditing}
                    placeholder="กรอกชื่อ"
                    required
                  />

                  <Input
                    label="นามสกุล"
                    value={profile.lastName || ''}
                    onChange={(value) => setProfile({ ...profile, lastName: value || undefined })}
                    disabled={!isEditing}
                    placeholder="กรอกนามสกุล"
                    required
                  />

                <Input
                  label="อีเมล"
                  type="email"
                  value={profile.email}
                  onChange={(value) => setProfile({ ...profile, email: value })}
                  disabled={!isEditing}
                  placeholder="กรอกอีเมล"
                  required
                />

                <Input
                  label="เบอร์โทรศัพท์"
                  type="tel"
                  value={profile.phone}
                  onChange={(value) => setProfile({ ...profile, phone: value })}
                  disabled={!isEditing}
                  placeholder="กรอกเบอร์โทรศัพท์"
                  required
                />

                <Input
                  label="Line ID"
                  value={profile.lineId || ''}
                  onChange={(value) => setProfile({ ...profile, lineId: value || undefined })}
                  disabled={!isEditing}
                  placeholder="เช่น yourlineid"
                  error={isEditing ? lineIdError(profile.lineId) : ''}
                />

                <Input
                  label="วันเกิด"
                  type="date"
                  value={profile.dob || ''}
                  onChange={(value) => setProfile({ ...profile, dob: value || undefined })}
                  disabled={!isEditing}
                  placeholder="เลือกวันเกิด"
                />
                </div>

                {profile.province && (
                  <Input
                    label="จังหวัดที่อยู่อาศัย"
                    value={profile.province}
                    onChange={(value) => setProfile({ ...profile, province: value || undefined })}
                    disabled={!isEditing}
                    placeholder="กรอกจังหวัดที่อยู่อาศัย"
                    required
                  />
                )}

                <div className="h-5"></div>
                <h3
                  ref={addressSectionRef}
                  id="current-address"
                  className="scroll-mt-24 text-primary font-bold"
                >
                  ที่อยู่ปัจจุบัน
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
                  <Input
                    label="บ้านเลขที่"
                    value={profile.addressHouseNo || ''}
                    onChange={(value) =>
                      setProfile({ ...profile, addressHouseNo: value || undefined })
                    }
                    disabled={!isEditing}
                    placeholder="กรอกบ้านเลขที่"
                  />
                  <Input
                    label="หมู่บ้าน"
                    value={profile.addressVillage || ''}
                    onChange={(value) =>
                      setProfile({ ...profile, addressVillage: value || undefined })
                    }
                    disabled={!isEditing}
                    placeholder="กรอกหมู่บ้าน"
                  />
                  <Input
                    label="ซอย"
                    value={profile.addressSoi || ''}
                    onChange={(value) =>
                      setProfile({ ...profile, addressSoi: value || undefined })
                    }
                    disabled={!isEditing}
                    placeholder="กรอกซอย"
                  />
                  <Input
                    label="ถนน"
                    value={profile.addressRoad || ''}
                    onChange={(value) =>
                      setProfile({ ...profile, addressRoad: value || undefined })
                    }
                    disabled={!isEditing}
                    placeholder="กรอกถนน"
                  />

                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-foreground">จังหวัด</label>
                    <Select<AddressSelectOption>
                      options={provinceOptions}
                      value={
                        profile.addressProvince
                          ? { value: profile.addressProvince, label: profile.addressProvince }
                          : null
                      }
                      onChange={(selected) =>
                        setProfile({
                          ...profile,
                          addressProvince: selected?.value || undefined,
                          addressDistrict: undefined,
                          addressSubDistrict: undefined,
                          addressPostalCode: undefined,
                        })
                      }
                      placeholder="เลือกจังหวัด"
                      classNamePrefix="react-select"
                      isDisabled={!isEditing}
                      isClearable
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-foreground">อำเภอ/เขต</label>
                    <Select<AddressSelectOption>
                      options={districtOptions}
                      value={
                        profile.addressDistrict
                          ? { value: profile.addressDistrict, label: profile.addressDistrict }
                          : null
                      }
                      onChange={(selected) =>
                        setProfile({
                          ...profile,
                          addressDistrict: selected?.value || undefined,
                          addressSubDistrict: undefined,
                          addressPostalCode: undefined,
                        })
                      }
                      placeholder="เลือกอำเภอ/เขต"
                      classNamePrefix="react-select"
                      isDisabled={!isEditing || !selectedProvince}
                      isClearable
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-foreground">ตำบล/แขวง</label>
                    <Select<AddressSelectOption>
                      options={subDistrictOptions}
                      value={
                        profile.addressSubDistrict
                          ? {
                              value: profile.addressSubDistrict,
                              label: profile.addressSubDistrict,
                            }
                          : null
                      }
                      onChange={(selected) => {
                        const subDistrictName = selected?.value || undefined;
                        const postalCode = subDistrictName
                          ? getPostalCodeForSubDistrict(subDistrictName, selectedDistrict?.id)
                          : undefined;
                        setProfile({
                          ...profile,
                          addressSubDistrict: subDistrictName,
                          addressPostalCode: postalCode,
                        });
                      }}
                      placeholder="เลือกตำบล/แขวง"
                      classNamePrefix="react-select"
                      isDisabled={!isEditing || !selectedDistrict}
                      isClearable
                    />
                  </div>

                  <Input
                    label="รหัสไปรษณีย์"
                    value={profile.addressPostalCode || ''}
                    onChange={() => {}}
                    disabled
                    placeholder="เลือกตำบล/แขวงเพื่อเติมอัตโนมัติ"
                  />
                </div>

                <div className="h-5"></div>
                  <div className="flex flex-col gap-1.5">
                    <h3 className="text-primary">
                      คุณเป็นครีเอเตอร์สายไหน ? <span className="text-destructive">*</span>
                    </h3>
                    <Select
                      options={categoryOptions}
                    isMulti
                    value={categoryOptions.filter((opt) =>
                      (profile.categoryIds || []).includes(opt.value),
                    )}
                    onChange={(selected) =>
                      setProfile({
                        ...profile,
                        categoryIds: (selected || []).map(
                          (opt: unknown) => (opt as { value: string }).value,
                        ),
                      })
                    }
                      placeholder="เลือกหมวดหมู่"
                      classNamePrefix="react-select"
                      isDisabled={!isEditing}
                    />
                  </div>
              </div>

              <SocialAccounts
                initialSocialAccounts={profile.socialAccounts}
                initialFollowerCounts={profile.followerCounts}
                requireAtLeastOne={false}
                showErrors={showSocialSubmitErrors}
                disabled={!isEditing}
                label="บัญชีโซเชียลมีเดีย"
                description=""
                onChange={(data) => {
                  socialFormValidRef.current = data.isValid;
                  setProfile({
                    ...profile,
                    socialAccounts: {
                      ...profile.socialAccounts,
                      ...data.socialAccounts,
                    },
                    followerCounts: {
                      ...profile.followerCounts,
                      ...data.followerCounts,
                    },
                  });
                }}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
                <Input
                  label="Budget เฉลี่ยต่อโพสต์"
                  type="text"
                  inputMode="numeric"
                  value={formatBudget(profile.budget)}
                  onChange={(value) => {
                    setProfile({ ...profile, budget: parseBudget(value) });
                  }}
                  disabled={!isEditing}
                  placeholder="0"
                />
              </div>

              {/* Password section for Facebook-only accounts */}
              {profile.facebookId && !profile.passwordHash && (
                <div className="mt-6 space-y-3 border-t border-border pt-6">
                  <h3 className="text-primary font-bold">ตั้งรหัสผ่านสำหรับเข้าสู่ระบบด้วยอีเมล</h3>
                  <p className="text-sm text-muted-foreground">
                    บัญชีของคุณถูกสร้างด้วย Facebook คุณสามารถตั้งรหัสผ่านเพื่อเข้าสู่ระบบด้วยอีเมลและใช้ฟีเจอร์กู้คืนรหัสผ่านได้
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      label="รหัสผ่านใหม่"
                      type="password"
                      value={newPassword}
                      onChange={setNewPassword}
                      disabled={!isEditing}
                      placeholder="กรอกรหัสผ่านใหม่"
                    />
                    <Input
                      label="ยืนยันรหัสผ่านใหม่"
                      type="password"
                      value={confirmPassword}
                      onChange={setConfirmPassword}
                      disabled={!isEditing}
                      placeholder="กรอกรหัสผ่านใหม่อีกครั้ง"
                    />
                  </div>
                  <div className="flex gap-3">
                    <Button
                      type="button"
                      onClick={handleSetPassword}
                      disabled={!isEditing || passwordSaving || !newPassword || !confirmPassword}
                    >
                      {passwordSaving ? 'กำลังตั้งรหัสผ่าน...' : 'ตั้งรหัสผ่าน'}
                    </Button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-6">
              <CreatorAffiliatePerformanceStats
                creatorId={creatorId}
                audience="creator"
                title="Performance Affiliate"
                showSyncedAt
              />
              <AffiliateGenerator creatorId={creatorId} showBackButton={false} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
