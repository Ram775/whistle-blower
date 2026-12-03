import { useState, useEffect } from "react";
import { User, Save } from "lucide-react";
import { authService } from "../../services/authService";
import { useAuth } from "../../context/AuthContext";
import { notify } from "../../utils/notify";

const initialProfileData = {
  first_Name: "",
  last_Name: "",
  email_id: "",
  mobile_no: "",
};

const Profile = () => {
  const { user, updateUser } = useAuth();

  const [loading, setLoading] = useState(false);
  const [profileData, setProfileData] = useState(initialProfileData);

  useEffect(() => {
    if (user) {
      setProfileData({
        first_Name: user.first_name || "",
        last_Name: user.last_name || "",
        email_id: user.email_id || "",
        mobile_no: user.mobile_no || "",
      });
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    const updatedValue =
      name === "mobile_no" ? value.replace(/\D/g, "").slice(0, 10) : value;

    setProfileData((prev) => ({
      ...prev,
      [name]: updatedValue,
    }));
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();

    if (loading) return;

    const payload = {
      ...profileData,
      first_Name: profileData.first_Name.trim(),
      last_Name: profileData.last_Name.trim(),
      email_id: profileData.email_id.trim(),
      mobile_no: profileData.mobile_no.trim(),
    };

    if (!payload.first_Name || !payload.email_id) {
      notify.error("Please fill all mandatory fields.");
      return;
    }

    if (payload.mobile_no && payload.mobile_no.length !== 10) {
      notify.error("Please enter a valid 10-digit mobile number.");
      return;
    }

    setLoading(true);

    try {
      const response = await authService.updateProfile(payload);

      if (response?.status) {
        const updatedUser = {
          ...user,
          first_name: payload.first_Name,
          last_name: payload.last_Name,
          email_id: payload.email_id,
          mobile_no: payload.mobile_no,
        };

        // Update AuthContext if the context provides this function.
        updateUser?.(updatedUser);

        notify.success(response.message || "Profile updated successfully!");
      } else {
        notify.error(response?.message || "Failed to update profile.");
      }
    } catch (error) {
      notify.error(
        error.response?.data?.message || "Failed to update profile.",
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full border border-gray-300 px-3 py-2.5 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 transition";

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
          {/* Header */}
          <div className="px-6 py-5 border-b border-gray-200 flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center">
              <User size={22} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-gray-800">
                Update Profile
              </h2>

              <p className="text-sm text-gray-500 mt-0.5">
                Update your personal information.
              </p>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleProfileUpdate} className="p-6 space-y-5">
            {/* First Name & Last Name */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  First Name <span className="text-red-600">*</span>
                </label>

                <input
                  type="text"
                  name="first_Name"
                  value={profileData.first_Name}
                  onChange={handleChange}
                  placeholder="Enter first name"
                  className={inputClass}
                  autoComplete="given-name"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Last Name
                </label>

                <input
                  type="text"
                  name="last_Name"
                  value={profileData.last_Name}
                  onChange={handleChange}
                  placeholder="Enter last name"
                  className={inputClass}
                  autoComplete="family-name"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Email Address <span className="text-red-600">*</span>
              </label>

              <input
                type="email"
                name="email_id"
                value={profileData.email_id}
                onChange={handleChange}
                placeholder="Enter email address"
                className={inputClass}
                autoComplete="email"
                required
              />
            </div>

            {/* Mobile */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Mobile Number
              </label>

              <div className="flex">
                <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-600 text-sm">
                  +91
                </span>

                <input
                  type="tel"
                  name="mobile_no"
                  value={profileData.mobile_no}
                  onChange={handleChange}
                  maxLength={10}
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="Enter 10-digit mobile number"
                  className="flex-1 min-w-0 border border-gray-300 px-3 py-2.5 rounded-r-md text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 transition"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="border-t border-gray-200 pt-5 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-gray-500">
                <span className="text-red-600">*</span> Mandatory fields
              </p>

              <button
                type="submit"
                disabled={loading || !user}
                className="w-full sm:w-auto btn_base btn_primary px-6 py-2.5 text-sm font-semibold text-white bg-slate-800 rounded-md hover:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-700 disabled:opacity-60 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    Update Profile
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Profile;
