import { useEffect, useRef, useState } from 'react';
import {
  fetchBorders,
  updateProfile,
  uploadAvatar,
  uploadCover,
  uploadNameplate,
  deleteNameplate,
} from '../../api/profile';
import Avatar from '../../components/Avatar';
import NameplateBanner from '../../components/NameplateBanner';
import UserName from '../../components/UserName';
import {
  CheckCircleIcon,
  ImageIcon,
  InfoIcon,
  MessageCircleIcon,
  PencilIcon,
  RingIcon,
  SaveIcon,
  TagIcon,
  TextFormatIcon,
  TrashIcon,
  UploadCloudIcon,
  UserIcon,
  UserPlusIcon,
} from '../../components/icons';
import { IMAGE_ACCEPT, uploadErrorMessage, validateImageFile } from '../../utils/files';
import { useProfile } from '../profile/useProfile';
import RichTextEditor from '../../components/editor/RichTextEditor';
import './ProfileSettings.css';

const MAX_IMAGE_MB = 10;

const EMPTY_BORDER = { id: 0, name: 'Empty border', author: 'Hellmione', url: null };

export default function ProfileSettings() {
  const { profile, setProfile, patchProfile } = useProfile();

  if (!profile) {
    return <p role="status">Loading profile…</p>;
  }

  // Remount the form when the profile id changes, so the fields start from it
  return <ProfileForm key={profile.id} profile={profile} setProfile={setProfile} patchProfile={patchProfile} />;
}

function ProfileForm({ profile, setProfile, patchProfile }) {
  const [borders, setBorders] = useState([EMPTY_BORDER]);
  const [borderId, setBorderId] = useState(profile.border?.id ?? 0);
  const [nameHtml, setNameHtml] = useState(profile.html_name ?? profile.name);
  const [title, setTitle] = useState(profile.title ?? '');
  const [statusText, setStatusText] = useState(profile.status_text ?? '');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(null);
  const [uploadError, setUploadError] = useState({});

  const avatarInput = useRef(null);
  const coverInput = useRef(null);
  const nameplateInput = useRef(null);

  // The editor only reads this on mount
  const [initialNameHtml] = useState(nameHtml);

  useEffect(() => {
    let cancelled = false;
    fetchBorders()
      .then((list) => {
        if (!cancelled) setBorders([EMPTY_BORDER, ...list]);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedBorder = borders.find((border) => border.id === borderId) ?? EMPTY_BORDER;

  async function handleUpload(kind, file) {
    const validationError = validateImageFile(file, MAX_IMAGE_MB);
    setUploadError((current) => ({ ...current, [kind]: validationError ?? '' }));
    if (validationError) return;

    setUploading(kind);
    try {
      if (kind === 'avatar') setProfile(await uploadAvatar(file));
      if (kind === 'cover') setProfile(await uploadCover(file));
      if (kind === 'nameplate') patchProfile(await uploadNameplate(file));
    } catch (error) {
      setUploadError((current) => ({ ...current, [kind]: uploadErrorMessage(error) }));
    } finally {
      setUploading(null);
    }
  }

  async function handleRemoveNameplate() {
    if (!window.confirm('Remove your name plate?')) return;

    setUploading('nameplate');
    try {
      await deleteNameplate();
      patchProfile({ nameplate_url: null });
    } catch {
      setUploadError((current) => ({ ...current, nameplate: 'Could not remove the name plate.' }));
    } finally {
      setUploading(null);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage('');
    setFormError('');

    try {
      const updated = await updateProfile({
        name: nameHtml,
        title: title || null,
        status_text: statusText || null,
        profile_picture_border_id: borderId,
      });
      setProfile(updated);
      setMessage('Your profile has been saved.');
    } catch (error) {
      if (error.status === 422) {
        setErrors(error.data?.errors ?? {});
      } else {
        setFormError('Could not save your profile. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  }

  // File inputs are reset so the same file can be picked again
  const fileInput = (ref, kind, label) => (
    <input
      ref={ref}
      type="file"
      accept={IMAGE_ACCEPT}
      className="sr-only"
      tabIndex={-1}
      aria-label={label}
      onChange={(event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (file) handleUpload(kind, file);
      }}
    />
  );

  return (
    <form className="settings-page profile-settings" onSubmit={handleSubmit} noValidate>
      <div className="settings-page__header">
        <UserIcon />
        <div>
          <h3>Profile</h3>
          <p>Customize your public profile, appearance and how you&apos;re seen in the chat.</p>
        </div>
      </div>

      {/* Cover + profile picture */}
      <div className="profile-cover">
        <div
          className="profile-cover__image"
          style={profile.cover_url ? { backgroundImage: `url("${encodeURI(profile.cover_url)}")` } : undefined}
        >
          <button
            type="button"
            className="icon-button profile-cover__edit"
            onClick={() => coverInput.current.click()}
            aria-label="Change cover picture"
          >
            <PencilIcon size={20} />
          </button>
        </div>
        <Avatar user={profile} size={116} borderUrl={selectedBorder.url} className="profile-cover__avatar" />
        <div className="profile-cover__buttons">
          <button type="button" className="btn" onClick={() => coverInput.current.click()} disabled={uploading === 'cover'}>
            <ImageIcon size={20} /> {uploading === 'cover' ? 'Uploading…' : 'Upload cover picture'}
          </button>
          <button type="button" className="btn" onClick={() => avatarInput.current.click()} disabled={uploading === 'avatar'}>
            <UserPlusIcon size={20} /> {uploading === 'avatar' ? 'Uploading…' : 'Upload profile picture'}
          </button>
        </div>
        {fileInput(coverInput, 'cover', 'Cover picture file')}
        {fileInput(avatarInput, 'avatar', 'Profile picture file')}
      </div>
      {(uploadError.cover || uploadError.avatar) && (
        <p className="error-message" role="alert">{uploadError.cover || uploadError.avatar}</p>
      )}

      {/* Border picker */}
      <div className="settings-card settings-card--stacked">
        <RingIcon />
        <div>
          <p className="settings-card__title" id="border-title">Profile picture border</p>
          <p className="settings-card__description">Choose a decorative border for your profile picture.</p>
        </div>
        <div className="settings-card__body">
          <div className="border-picker" role="radiogroup" aria-labelledby="border-title">
            {borders.map((border) => {
              const selected = border.id === borderId;
              return (
                <button
                  key={border.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`border-picker__option${selected ? ' is-selected' : ''}`}
                  onClick={() => setBorderId(border.id)}
                >
                  <span className="border-picker__preview">
                    {border.url ? <img src={border.url} alt="" /> : <span className="border-picker__empty" />}
                    {selected && <CheckCircleIcon size={22} className="border-picker__check" />}
                  </span>
                  <span className="border-picker__name">{border.name}</span>
                  <span className="border-picker__author">{border.author}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Name plate */}
      <div className="settings-card nameplate-card">
        <ImageIcon />
        <div>
          <p className="settings-card__title">Name plate (Banner)</p>
          <p className="settings-card__description">
            A small banner that appears behind your name in the chat (like Discord).
          </p>
        </div>
        <div className="settings-card__body nameplate-card__body">
          <div className="nameplate-card__preview">
            <span className="nameplate-card__preview-label">Preview:</span>
            <NameplateBanner url={profile.nameplate_url} className="nameplate-card__banner">
              <Avatar user={profile} size={32} borderUrl={selectedBorder.url} />
              <span className="nameplate-card__name">
                <UserName user={profile} />
              </span>
            </NameplateBanner>
          </div>
          <div className="nameplate-card__actions">
            <button
              type="button"
              className="btn btn--accent"
              onClick={() => nameplateInput.current.click()}
              disabled={uploading === 'nameplate'}
            >
              <UploadCloudIcon size={20} /> {uploading === 'nameplate' ? 'Uploading…' : 'Upload name plate'}
            </button>
            {profile.nameplate_url && (
              <button
                type="button"
                className="btn btn--danger btn--icon"
                onClick={handleRemoveNameplate}
                disabled={uploading === 'nameplate'}
                aria-label="Remove name plate"
              >
                <TrashIcon size={20} />
              </button>
            )}
            <span
              className="nameplate-card__info"
              tabIndex={0}
              role="note"
              aria-label="Name plate image tips"
              title="Wide images work best (about 600 × 120 px). Animated GIFs are supported."
            >
              <InfoIcon size={22} />
            </span>
            {fileInput(nameplateInput, 'nameplate', 'Name plate file')}
          </div>
          <p className="nameplate-card__hint">PNG, JPG, JPEG, GIF, WebP, etc. (max {MAX_IMAGE_MB} MB)</p>
          {uploadError.nameplate && <p className="field-error" role="alert">{uploadError.nameplate}</p>}
        </div>
      </div>

      {/* Name */}
      <div className="settings-card">
        <TextFormatIcon />
        <div>
          <p className="settings-card__title" id="name-label">Name</p>
          <p className="settings-card__description">Your display name in the chat (can use formatting).</p>
        </div>
        <div className="settings-card__body">
          <RichTextEditor
            id="profile-name"
            label="Name"
            labelledBy="name-label"
            describedBy={errors.name ? 'name-error' : undefined}
            initialHtml={initialNameHtml}
            onChange={setNameHtml}
            invalid={Boolean(errors.name)}
            emoji
          />
          {errors.name && <p className="field-error" id="name-error">{errors.name[0]}</p>}
        </div>
      </div>

      {/* Title */}
      <div className="settings-card">
        <TagIcon />
        <div>
          <label className="settings-card__title" htmlFor="profile-title">Title</label>
          <p className="settings-card__description">A short role or description shown under your name.</p>
        </div>
        <div className="settings-card__body">
          <input
            id="profile-title"
            className="text-input"
            maxLength={100}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'title-error' : undefined}
          />
          {errors.title && <p className="field-error" id="title-error">{errors.title[0]}</p>}
        </div>
      </div>

      {/* Status text */}
      <div className="settings-card">
        <MessageCircleIcon />
        <div>
          <label className="settings-card__title" htmlFor="profile-status">Status text</label>
          <p className="settings-card__description">A custom status message (e.g. Away, Working, etc.).</p>
        </div>
        <div className="settings-card__body">
          <input
            id="profile-status"
            className="text-input"
            placeholder="Status text"
            maxLength={300}
            value={statusText}
            onChange={(event) => setStatusText(event.target.value)}
            aria-invalid={Boolean(errors.status_text)}
            aria-describedby={errors.status_text ? 'status-error' : undefined}
          />
          {errors.status_text && <p className="field-error" id="status-error">{errors.status_text[0]}</p>}
        </div>
      </div>

      {message && <p className="status-message" role="status">{message}</p>}
      {formError && <p className="error-message" role="alert">{formError}</p>}

      <div className="settings-actions">
        <button type="submit" className="btn btn--primary" disabled={saving}>
          <SaveIcon /> {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}
