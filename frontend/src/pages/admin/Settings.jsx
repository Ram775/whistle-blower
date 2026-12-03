import { useState, useEffect } from "react";
import { Save, Upload, X, Building2, Globe, ImageIcon, Loader2 } from "lucide-react";
import { settingsService } from "../../services/settingsService";
import { notify } from "../../utils/notify";

const Settings = () => {
  const [activeTab, setActiveTab] = useState("general");
  const [settings, setSettings] = useState([]);
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const response = await settingsService.getSettings();
      if (response.status) {
        setSettings(response.data);
        const obj = {};
        response.data.forEach((item) => {
          obj[item.config_key] = item.config_value || "";
        });
        setFormData(obj);
      }
    } catch (error) {
      notify.error("Failed to load settings");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const response = await settingsService.updateSettings(formData);
      if (response.status) {
        notify.success("Settings saved successfully!");
      }
    } catch (error) {
      notify.error(error.response?.data?.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (e, fieldName) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    const uploadData = new FormData();
    uploadData.append("file", file);
    uploadData.append("save_folder", "setting_logo");

    try {
      const response = await settingsService.uploadSingleImage(uploadData);
      if (response.status) {
        setFormData({ ...formData, [fieldName]: response.filename });
        notify.success("Image uploaded successfully!");
      }
    } catch (error) {
      notify.error("Image upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = async (fieldName) => {
    const currentImage = formData[fieldName];
    if (!currentImage) return;

    try {
      await settingsService.removeSingleImage(currentImage);
      setFormData({ ...formData, [fieldName]: "" });
      notify.success("Image removed");
    } catch (error) {
      notify.error("Failed to remove image");
    }
  };

  if (loading) {
    return (
      <div
        className="flex items-center justify-center h-64 text-primary-dark"
        role="status"
        aria-live="polite"
      >
        <Loader2 className="animate-spin mr-2" aria-hidden="true" />
        <span>Loading settings...</span>
      </div>
    );
  }

  const isBusy = saving || uploading;

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
        <h2 className="text-lg font-bold text-primary-dark">
          Settings Management
        </h2>
      </div>

      <div className="p-4 md:p-5 flex flex-col gap-6">
        {/* Tabs (Flat & Clean) */}
        <div
          className="flex space-x-1 border-b border-gray-200 w-full overflow-x-auto hide-scrollbar"
          role="tablist"
          aria-label="Settings sections"
        >
          <button
            type="button"
            role="tab"
            id="tab-general"
            aria-selected={activeTab === "general"}
            aria-controls="panel-general"
            tabIndex={activeTab === "general" ? 0 : -1}
            onClick={() => setActiveTab("general")}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
              activeTab === "general"
                ? "border-primary-dark text-primary-dark"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            <Building2 size={16} aria-hidden="true" /> General Settings
          </button>
          <button
            type="button"
            role="tab"
            id="tab-image"
            aria-selected={activeTab === "image"}
            aria-controls="panel-image"
            tabIndex={activeTab === "image" ? 0 : -1}
            onClick={() => setActiveTab("image")}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
              activeTab === "image"
                ? "border-primary-dark text-primary-dark"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            <ImageIcon size={16} aria-hidden="true" /> Logo &amp; Images
          </button>
        </div>

        {/* Form Container */}
        <form
          onSubmit={handleSubmit}
          className="relative space-y-8"
          aria-busy={isBusy}
        >
          {/* Saving overlay */}
          {isBusy && (
            <div
              className="absolute inset-0 bg-white/60 backdrop-blur-[1px] z-10 flex items-center justify-center rounded-lg"
              role="status"
              aria-live="polite"
              aria-label={saving ? "Saving settings" : "Uploading image"}
            >
              <Loader2
                className="animate-spin text-primary-dark"
                size={32}
                aria-hidden="true"
              />
              <span className="sr-only">
                {saving ? "Saving settings..." : "Uploading image..."}
              </span>
            </div>
          )}

          {/* ===== GENERAL TAB ===== */}
          {activeTab === "general" && (
            <div
              id="panel-general"
              role="tabpanel"
              aria-labelledby="tab-general"
              className="space-y-8 animate-in"
            >
              {/* Company Info Section */}
              <fieldset>
                <legend className="text-md font-bold text-primary-dark border-b pb-2 mb-4 flex items-center gap-2 w-full">
                  <Building2 size={18} aria-hidden="true" /> Company Information
                </legend>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="config_company_name"
                      className="block text-sm font-semibold text-gray-700 mb-1"
                    >
                      Company Name <span className="text-red-500" aria-hidden="true">*</span>
                      <span className="sr-only">(required)</span>
                    </label>
                    <input
                      id="config_company_name"
                      type="text"
                      value={formData.config_company_name || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          config_company_name: e.target.value,
                        })
                      }
                      className="form_input"
                      autoComplete="organization"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="config_company_email"
                      className="block text-sm font-semibold text-gray-700 mb-1"
                    >
                      Company Email <span className="text-red-500" aria-hidden="true">*</span>
                      <span className="sr-only">(required)</span>
                    </label>
                    <input
                      id="config_company_email"
                      type="text"
                      value={formData.config_company_email || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          config_company_email: e.target.value,
                        })
                      }
                      className="form_input"
                      aria-describedby="config_company_email_hint"
                      autoComplete="email"
                    />
                    <p
                      id="config_company_email_hint"
                      className="text-[11px] text-gray-500 mt-1"
                    >
                      Separate multiple emails with comma ( , )
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="config_company_mobile_number"
                      className="block text-sm font-semibold text-gray-700 mb-1"
                    >
                      Company Mobile Number <span className="text-red-500" aria-hidden="true">*</span>
                      <span className="sr-only">(required)</span>
                    </label>
                    <input
                      id="config_company_mobile_number"
                      type="tel"
                      inputMode="tel"
                      value={formData.config_company_mobile_number || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          config_company_mobile_number: e.target.value,
                        })
                      }
                      className="form_input"
                      aria-describedby="config_company_mobile_number_hint"
                      autoComplete="tel"
                    />
                    <p
                      id="config_company_mobile_number_hint"
                      className="text-[11px] text-gray-500 mt-1"
                    >
                      Separate multiple mobiles with comma ( , )
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="config_company_landline_number"
                      className="block text-sm font-semibold text-gray-700 mb-1"
                    >
                      Company Landline Number <span className="text-red-500" aria-hidden="true">*</span>
                      <span className="sr-only">(required)</span>
                    </label>
                    <input
                      id="config_company_landline_number"
                      type="tel"
                      inputMode="tel"
                      value={formData.config_company_landline_number || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          config_company_landline_number: e.target.value,
                        })
                      }
                      className="form_input"
                      autoComplete="tel"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label
                      htmlFor="config_company_address"
                      className="block text-sm font-semibold text-gray-700 mb-1"
                    >
                      Company Address
                    </label>
                    <textarea
                      id="config_company_address"
                      rows="3"
                      value={formData.config_company_address || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          config_company_address: e.target.value,
                        })
                      }
                      className="form_input resize-none"
                      autoComplete="street-address"
                    ></textarea>
                  </div>
                </div>
              </fieldset>

              {/* Social Media Section */}
              <fieldset className="border-t border-gray-100 pt-6">
                <legend className="text-md font-bold text-primary-dark mb-4 flex items-center gap-2">
                  <Globe size={18} aria-hidden="true" /> Social Media Links
                </legend>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="config_facebook"
                      className="block text-sm font-semibold text-gray-700 mb-1"
                    >
                      Facebook URL
                    </label>
                    <input
                      id="config_facebook"
                      type="url"
                      value={formData.config_facebook || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          config_facebook: e.target.value,
                        })
                      }
                      className="form_input"
                      placeholder="https://facebook.com/..."
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="config_instagram"
                      className="block text-sm font-semibold text-gray-700 mb-1"
                    >
                      Instagram URL
                    </label>
                    <input
                      id="config_instagram"
                      type="url"
                      value={formData.config_instagram || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          config_instagram: e.target.value,
                        })
                      }
                      className="form_input"
                      placeholder="https://instagram.com/..."
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="config_linkedin"
                      className="block text-sm font-semibold text-gray-700 mb-1"
                    >
                      LinkedIn URL
                    </label>
                    <input
                      id="config_linkedin"
                      type="url"
                      value={formData.config_linkedin || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          config_linkedin: e.target.value,
                        })
                      }
                      className="form_input"
                      placeholder="https://linkedin.com/..."
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="config_twitter"
                      className="block text-sm font-semibold text-gray-700 mb-1"
                    >
                      Twitter URL
                    </label>
                    <input
                      id="config_twitter"
                      type="url"
                      value={formData.config_twitter || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          config_twitter: e.target.value,
                        })
                      }
                      className="form_input"
                      placeholder="https://twitter.com/..."
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="config_you_tube"
                      className="block text-sm font-semibold text-gray-700 mb-1"
                    >
                      YouTube URL
                    </label>
                    <input
                      id="config_you_tube"
                      type="url"
                      value={formData.config_you_tube || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          config_you_tube: e.target.value,
                        })
                      }
                      className="form_input"
                      placeholder="https://youtube.com/..."
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="config_google_map_address_link"
                      className="block text-sm font-semibold text-gray-700 mb-1"
                    >
                      Google Map Address Link
                    </label>
                    <input
                      id="config_google_map_address_link"
                      type="url"
                      value={formData.config_google_map_address_link || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          config_google_map_address_link: e.target.value,
                        })
                      }
                      className="form_input"
                      placeholder="https://maps.google.com/..."
                    />
                  </div>
                </div>
              </fieldset>

              {/* Other Settings */}
              <fieldset className="border-t border-gray-100 pt-6">
                <legend className="text-md font-bold text-primary-dark mb-4">
                  Other Settings
                </legend>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="md:col-span-2">
                    <label
                      htmlFor="config_getting_complaint_email"
                      className="block text-sm font-semibold text-gray-700 mb-1"
                    >
                      Getting Complaint Details Emails
                    </label>
                    <textarea
                      id="config_getting_complaint_email"
                      rows="2"
                      value={formData.config_getting_complaint_email || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          config_getting_complaint_email: e.target.value,
                        })
                      }
                      className="form_input resize-none"
                      aria-describedby="config_getting_complaint_email_hint"
                    ></textarea>
                    <p
                      id="config_getting_complaint_email_hint"
                      className="text-[11px] text-gray-500 mt-1"
                    >
                      Separate multiple emails with comma ( , )
                    </p>
                  </div>
                  <div>
                    <label
                      htmlFor="is_banner_active"
                      className="block text-sm font-semibold text-gray-700 mb-1"
                    >
                      Curtain (Banner) is Active
                    </label>
                    <select
                      id="is_banner_active"
                      value={formData.is_banner_active || "1"}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          is_banner_active: e.target.value,
                        })
                      }
                      className="form_input"
                    >
                      <option value="1">Yes</option>
                      <option value="0">No</option>
                    </select>
                  </div>
                </div>
              </fieldset>
            </div>
          )}

          {/* ===== IMAGE TAB ===== */}
          {activeTab === "image" && (
            <div
              id="panel-image"
              role="tabpanel"
              aria-labelledby="tab-image"
              className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in"
            >
              {/* Company Logo */}
              <div className="bg-gray-50/50 p-4 rounded border border-gray-200">
                <label
                  htmlFor="company_logo_input"
                  className="block text-sm font-semibold text-primary-dark mb-3"
                >
                  Company Logo
                </label>

                <div className="flex items-center gap-4 mb-4">
                  <div className="w-24 h-24 bg-white border-2 border-dashed border-gray-300 rounded flex items-center justify-center overflow-hidden shrink-0">
                    {formData.company_logo ? (
                      <img
                        src={`${import.meta.env.VITE_UPLOAD_BASE_URL}/${formData.company_logo}`}
                        alt="Current company logo preview"
                        className="h-full w-full object-contain p-2"
                      />
                    ) : (
                      <ImageIcon
                        size={24}
                        className="text-gray-400"
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  <div className="flex flex-col gap-2 flex-1">
                    <label
                      htmlFor="company_logo_input"
                      className="cursor-pointer bg-white border border-gray-300 px-4 py-2 rounded text-sm font-medium text-center hover:bg-gray-50 transition-colors shadow-sm touch-target"
                    >
                      <span className="flex items-center justify-center gap-2 text-gray-700">
                        <Upload size={16} aria-hidden="true" /> Choose File
                      </span>
                      <input
                        id="company_logo_input"
                        type="file"
                        className="sr-only"
                        accept="image/*"
                        onChange={(e) => handleImageUpload(e, "company_logo")}
                        aria-describedby="company_logo_hint"
                      />
                    </label>
                    {formData.company_logo && (
                      <button
                        type="button"
                        onClick={() => handleRemoveImage("company_logo")}
                        className="text-red-600 bg-red-50 hover:bg-red-100 px-4 py-2 rounded text-sm font-medium transition-colors flex items-center justify-center gap-2 touch-target"
                        aria-label="Remove company logo"
                      >
                        <X size={16} aria-hidden="true" /> Remove
                      </button>
                    )}
                  </div>
                </div>
                <p
                  id="company_logo_hint"
                  className="text-xs text-gray-500"
                >
                  Recommended size: 200x50px, PNG or SVG
                </p>
              </div>

              {/* Company Fav Logo */}
              <div className="bg-gray-50/50 p-4 rounded border border-gray-200">
                <label
                  htmlFor="company_fav_logo_input"
                  className="block text-sm font-semibold text-primary-dark mb-3"
                >
                  Company Favicon
                </label>

                <div className="flex items-center gap-4 mb-4">
                  <div className="w-24 h-24 bg-white border-2 border-dashed border-gray-300 rounded flex items-center justify-center overflow-hidden shrink-0">
                    {formData.company_fav_logo ? (
                      <img
                        src={`${import.meta.env.VITE_UPLOAD_BASE_URL}/${formData.company_fav_logo}`}
                        alt="Current company favicon preview"
                        className="h-full w-full object-contain p-2"
                      />
                    ) : (
                      <ImageIcon
                        size={24}
                        className="text-gray-400"
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  <div className="flex flex-col gap-2 flex-1">
                    <label
                      htmlFor="company_fav_logo_input"
                      className="cursor-pointer bg-white border border-gray-300 px-4 py-2 rounded text-sm font-medium text-center hover:bg-gray-50 transition-colors shadow-sm touch-target"
                    >
                      <span className="flex items-center justify-center gap-2 text-gray-700">
                        <Upload size={16} aria-hidden="true" /> Choose File
                      </span>
                      <input
                        id="company_fav_logo_input"
                        type="file"
                        className="sr-only"
                        accept="image/*"
                        onChange={(e) =>
                          handleImageUpload(e, "company_fav_logo")
                        }
                        aria-describedby="company_fav_logo_hint"
                      />
                    </label>
                    {formData.company_fav_logo && (
                      <button
                        type="button"
                        onClick={() => handleRemoveImage("company_fav_logo")}
                        className="text-red-600 bg-red-50 hover:bg-red-100 px-4 py-2 rounded text-sm font-medium transition-colors flex items-center justify-center gap-2 touch-target"
                        aria-label="Remove company favicon"
                      >
                        <X size={16} aria-hidden="true" /> Remove
                      </button>
                    )}
                  </div>
                </div>
                <p
                  id="company_fav_logo_hint"
                  className="text-xs text-gray-500"
                >
                  Recommended size: 32x32px, PNG or ICO
                </p>
              </div>
            </div>
          )}

          {/* Submit Button */}
          <div className="border-t border-gray-200 pt-6 flex justify-end">
            <button
              type="submit"
              disabled={isBusy}
              className="btn_primary flex items-center gap-2 px-6 py-2 rounded text-sm font-semibold shadow-sm touch-target"
              aria-busy={saving}
            >
              {saving ? (
                <>
                  <Loader2
                    size={16}
                    className="animate-spin"
                    aria-hidden="true"
                  />{" "}
                  Saving...
                </>
              ) : (
                <>
                  <Save size={16} aria-hidden="true" /> Save Settings
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Settings;