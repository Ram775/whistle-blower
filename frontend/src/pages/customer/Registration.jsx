import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import {
  ShieldCheck,
  Upload,
  ArrowLeft,
  ArrowRight,
  Mail,
  CheckCircle2,
  MapPin,
  UserCheck,
  FileText,
  Loader2,
  FileCheck,
  X,
  Send,
  Lock,
  AlertCircle,
  Building2,
  Info,
} from "lucide-react";

import { masterService } from "../../services/masterService";
import { complaintService } from "../../services/complaintService";
import { notify } from "../../utils/notify";

const Registration = () => {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [liveMessage, setLiveMessage] = useState("");

  const stepHeadingRef = useRef(null);

  // OTP
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpToken, setOtpToken] = useState("");
  const [verifiedToken, setVerifiedToken] = useState("");

  // Dropdowns
  const [disclosures, setDisclosures] = useState([]);
  const [angles, setAngles] = useState([]);
  const [states, setStates] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [cities, setCities] = useState([]);

  // Prevent stale dropdown responses
  const districtRequestRef = useRef(0);
  const cityRequestRef = useRef(0);

  const [formData, setFormData] = useState({
    first_name: "",
    middle_name: "",
    last_name: "",
    gender: "Male",
    dob: "",
    mobile_no: "",
    landline_no: "",
    id_type: "Adhar Number",
    id_number: "",
    eligibility_of_whistle_blower: "Employee",
    disclosure_against: "",
    sr_number: "",
    address_line1: "",
    address_line2: "",
    address_line3: "",
    pincode: "",
    state_id: "",
    district_id: "",
    city_id: "",
    city_name: "",
    determinationof_vigilance_angle_id: "",
    complaint_description: "",
    remarks: "",
  });

  const [idPhoto, setIdPhoto] = useState(null);
  const [complaintDoc, setComplaintDoc] = useState(null);

  // Accessibility: focus the new step heading after navigation
  useEffect(() => {
    stepHeadingRef.current?.focus();
  }, [step]);

  // Dropdown API calls
  useEffect(() => {
    let isMounted = true;

    const fetchDropdowns = async () => {
      const results = await Promise.allSettled([
        masterService.getPublicDisclosures(),
        masterService.getPublicVigilanceAngles(),
        masterService.getStateList(),
      ]);

      if (!isMounted) return;

      const [disclosureRes, angleRes, stateRes] = results;

      if (disclosureRes.status === "fulfilled") {
        setDisclosures(disclosureRes.value?.data || []);
      } else {
        notify.error("Failed to load disclosure options");
      }

      if (angleRes.status === "fulfilled") {
        setAngles(angleRes.value?.data || []);
      } else {
        notify.error("Failed to load vigilance angles");
      }

      if (stateRes.status === "fulfilled") {
        setStates(stateRes.value?.data || []);
      } else {
        notify.error("Failed to load states");
      }
    };

    fetchDropdowns();

    return () => {
      isMounted = false;
      districtRequestRef.current++;
      cityRequestRef.current++;
    };
  }, []);

  // Validation helpers
  const setFieldError = (name, message) => {
    setFieldErrors((prev) => ({
      ...prev,
      [name]: message,
    }));
  };

  const clearFieldError = (name) => {
    setFieldErrors((prev) => {
      const updated = { ...prev };
      delete updated[name];
      return updated;
    });
  };

  const validateEmail = (value) => {
    const trimmed = value.trim();

    if (!trimmed) return "Email Address is required.";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
      return "Please enter a valid email address.";
    }

    if (trimmed.length > 254) {
      return "Email address is too long.";
    }

    return "";
  };

  const validateMobile = (value) => {
    const trimmed = value.trim();

    if (!trimmed) return "Mobile Number is required.";

    if (!/^[6-9]\d{9}$/.test(trimmed)) {
      return "Enter a valid 10-digit Indian mobile number.";
    }

    return "";
  };

  const validatePincode = (value) => {
    const trimmed = value.trim();

    if (!trimmed) return "PIN Code is required.";

    if (!/^\d{6}$/.test(trimmed)) {
      return "PIN Code must be exactly 6 digits.";
    }

    return "";
  };

  const validateLandline = (value) => {
    const trimmed = value.trim();

    if (!trimmed) return "";

    if (!/^[0-9+\-\s]{6,15}$/.test(trimmed)) {
      return "Enter a valid landline number.";
    }

    return "";
  };

  const validateIdNumber = (type, value) => {
    const trimmed = value.trim();

    if (!trimmed) return `${type} is required.`;

    switch (type) {
      case "PAN Number":
        return /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(trimmed.toUpperCase())
          ? ""
          : "Invalid PAN. Format: ABCDE1234F";

      case "Passport Number":
        return /^[A-Z][0-9]{7}$/.test(trimmed.toUpperCase())
          ? ""
          : "Invalid Passport. Format: A1234567";

      case "VoterID Number":
        return /^[A-Z]{3}[0-9]{7}$/.test(trimmed.toUpperCase())
          ? ""
          : "Invalid Voter ID. Format: ABC1234567";

      case "Adhar Number":
        return /^\d{12}$/.test(trimmed.replace(/\s/g, ""))
          ? ""
          : "Aadhaar must be exactly 12 digits.";

      case "Employee ID":
        return /^[A-Za-z0-9]{4,20}$/.test(trimmed)
          ? ""
          : "Employee ID must be 4–20 alphanumeric.";

      default:
        return trimmed.length >= 3 ? "" : "ID must be at least 3 characters.";
    }
  };

  const validateDOB = (value) => {
    if (!value) return "Date of Birth is required.";

    const dob = new Date(`${value}T00:00:00`);
    const today = new Date();

    today.setHours(0, 0, 0, 0);

    if (Number.isNaN(dob.getTime())) {
      return "Invalid Date of Birth.";
    }

    if (dob > today) {
      return "Date of Birth cannot be in the future.";
    }

    let age = today.getFullYear() - dob.getFullYear();

    const monthDifference = today.getMonth() - dob.getMonth();

    if (
      monthDifference < 0 ||
      (monthDifference === 0 && today.getDate() < dob.getDate())
    ) {
      age--;
    }

    if (age < 18) return "You must be at least 18 years old.";
    if (age > 120) return "Please enter a valid Date of Birth.";

    return "";
  };

  const getLocalDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const validateFile = (file, allowedTypes, maxMB, label) => {
    if (!file) return "";

    if (file.size > maxMB * 1024 * 1024) {
      return `${label} must be under ${maxMB}MB.`;
    }

    const fileName = file.name.toLowerCase();

    const typeOk =
      allowedTypes.some((type) => file.type === type) ||
      allowedTypes.some(
        (type) => type.startsWith(".") && fileName.endsWith(type),
      );

    if (!typeOk) {
      return `${label}: unsupported file type.`;
    }

    return "";
  };

  // Common field accessibility attributes
  const fieldA11y = (name) => ({
    id: name,
    "aria-invalid": fieldErrors[name] ? "true" : "false",
    "aria-describedby": fieldErrors[name] ? `${name}-error` : undefined,
  });

  // State change
  const handleStateChange = async (e) => {
    const stateId = e.target.value;
    const requestId = ++districtRequestRef.current;

    cityRequestRef.current++;

    setFormData((prev) => ({
      ...prev,
      state_id: stateId,
      district_id: "",
      city_id: "",
      city_name: "",
    }));

    setDistricts([]);
    setCities([]);

    clearFieldError("state_id");
    clearFieldError("district_id");
    clearFieldError("city_id");
    clearFieldError("city_name");

    if (!stateId) return;

    try {
      const response = await masterService.getDistrictsByState(stateId);

      if (requestId !== districtRequestRef.current) return;

      setDistricts(response?.data || []);
    } catch {
      if (requestId === districtRequestRef.current) {
        notify.error("Failed to load districts");
      }
    }
  };

  // District change
  const handleDistrictChange = async (e) => {
    const districtId = e.target.value;
    const requestId = ++cityRequestRef.current;

    setFormData((prev) => ({
      ...prev,
      district_id: districtId,
      city_id: "",
      city_name: "",
    }));

    setCities([]);

    clearFieldError("district_id");
    clearFieldError("city_id");
    clearFieldError("city_name");

    if (!districtId) return;

    try {
      const response = await masterService.getCitiesByDistrict(districtId);

      if (requestId !== cityRequestRef.current) return;

      setCities(response?.data || []);
    } catch {
      if (requestId === cityRequestRef.current) {
        notify.error("Failed to load cities");
      }
    }
  };

  // City change
  const handleCityChange = (e) => {
    const value = e.target.value;

    setFormData((prev) => ({
      ...prev,
      city_id: value,
      city_name: value === "0" ? prev.city_name : "",
    }));

    clearFieldError("city_id");
    clearFieldError("city_name");
  };

  // Send OTP
  const handleSendOtp = async (e) => {
    e.preventDefault();

    if (loading) return;

    const emailError = validateEmail(email);

    if (emailError) {
      setFieldError("email", emailError);
      notify.error(emailError);
      return;
    }

    clearFieldError("email");
    setLoading(true);
    setLiveMessage("Sending verification OTP.");

    try {
      const response = await complaintService.sendOtp(email.trim());

      if (response.success) {
        setOtpToken(response.otp_token);
        setOtp("");
        setLiveMessage("OTP sent successfully to your email address.");
        notify.success("OTP sent to your email. Please check.");
      } else {
        setLiveMessage(response.message || "Failed to send OTP.");
        notify.error(response.message || "Failed to send OTP");
      }
    } catch (err) {
      const data = err.response?.data;

      if (data?.email_registered) {
        setLiveMessage(data.message || "This email is already registered.");
        notify.warning(data.message || "This email is already registered.");

        setTimeout(() => {
          navigate("/login");
        }, 2000);
      } else {
        setLiveMessage(data?.message || "Failed to send OTP.");
        notify.error(data?.message || "Failed to send OTP");
      }
    } finally {
      setLoading(false);
    }
  };

  // Change email
  const handleChangeEmail = () => {
    setOtpToken("");
    setOtp("");
    setVerifiedToken("");
    setEmail("");

    clearFieldError("email");
    clearFieldError("otp");

    setLiveMessage("Email address can now be changed.");
  };

  // Verify OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault();

    if (loading) return;

    if (!otp || !/^\d{6}$/.test(otp)) {
      setFieldError("otp", "Please enter a valid 6-digit OTP.");
      notify.error("Please enter a valid 6-digit OTP.");
      return;
    }

    clearFieldError("otp");
    setLoading(true);
    setLiveMessage("Verifying OTP.");

    try {
      const response = await complaintService.verifyOtp(otp, otpToken);

      if (response.success) {
        setVerifiedToken(response.verified_token);
        setLiveMessage("Email verified successfully.");
        setStep(2);

        notify.success("Email verified successfully!");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setLiveMessage(response.message || "OTP verification failed.");
        notify.error(response.message || "OTP verification failed");
      }
    } catch (err) {
      const data = err.response?.data;

      if (data?.email_registered) {
        notify.warning(data.message || "This email is already registered.");

        setTimeout(() => {
          navigate("/login");
        }, 2000);
      } else {
        setLiveMessage(data?.message || "Invalid OTP.");
        notify.error(data?.message || "Invalid OTP. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  // General input change
  const handleChange = (e) => {
    const { name, value } = e.target;

    let finalValue = value;

    if (name === "mobile_no" || name === "pincode") {
      finalValue = value.replace(/\D/g, "");

      if (name === "mobile_no") {
        finalValue = finalValue.slice(0, 10);
      }

      if (name === "pincode") {
        finalValue = finalValue.slice(0, 6);
      }
    }

    if (
      name === "id_number" &&
      ["PAN Number", "Passport Number", "VoterID Number"].includes(
        formData.id_type,
      )
    ) {
      finalValue = value.toUpperCase();
    }

    setFormData((prev) => ({
      ...prev,
      [name]: finalValue,
    }));

    if (fieldErrors[name]) {
      clearFieldError(name);
    }
  };

  // File change
  const handleFileChange = (
    e,
    setter,
    allowedTypes,
    maxMB,
    label,
    errorKey,
  ) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const fileError = validateFile(file, allowedTypes, maxMB, label);

    if (fileError) {
      notify.error(fileError);
      setFieldError(errorKey, fileError);
      e.target.value = "";
      return;
    }

    clearFieldError(errorKey);
    setter(file);
    setLiveMessage(`${label} selected successfully.`);
  };

  // Step 2 validation
  const handleNext = (e) => {
    e.preventDefault();

    const errors = {};

    const mobileError = validateMobile(formData.mobile_no);
    const landlineError = validateLandline(formData.landline_no);
    const pinError = validatePincode(formData.pincode);

    if (mobileError) errors.mobile_no = mobileError;
    if (landlineError) errors.landline_no = landlineError;
    if (pinError) errors.pincode = pinError;

    if (!formData.state_id) {
      errors.state_id = "Please select a state.";
    }

    if (!formData.district_id) {
      errors.district_id = "Please select a district.";
    }

    if (!formData.city_id) {
      errors.city_id = "Please select a city.";
    }

    if (formData.city_id === "0" && !formData.city_name.trim()) {
      errors.city_name = "Please enter city name for Other option.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors((prev) => ({ ...prev, ...errors }));
      setLiveMessage("Please correct the errors before proceeding.");
      notify.error("Please fix the highlighted fields.");
      return;
    }

    setFieldErrors((prev) => {
      const updated = { ...prev };

      [
        "mobile_no",
        "landline_no",
        "pincode",
        "state_id",
        "district_id",
        "city_id",
        "city_name",
      ].forEach((key) => delete updated[key]);

      return updated;
    });

    setStep(3);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePrevious = () => {
    setStep((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Final submission
  const handleFullSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    const errors = {};

    if (!formData.first_name.trim()) {
      errors.first_name = "First name is required.";
    }

    if (!formData.last_name.trim()) {
      errors.last_name = "Last name is required.";
    }

    const dobError = validateDOB(formData.dob);
    const idError = validateIdNumber(formData.id_type, formData.id_number);

    if (dobError) errors.dob = dobError;
    if (idError) errors.id_number = idError;

    if (!formData.sr_number.trim()) {
      errors.sr_number = "SR Number is required.";
    }

    if (!formData.determinationof_vigilance_angle_id) {
      errors.determinationof_vigilance_angle_id =
        "Please select a vigilance angle.";
    }

    if (!formData.disclosure_against) {
      errors.disclosure_against = "Please select disclosure against.";
    }

    if (!formData.complaint_description.trim()) {
      errors.complaint_description = "Complaint description is required.";
    } else if (formData.complaint_description.trim().length < 20) {
      errors.complaint_description =
        "Description must be at least 20 characters.";
    }

    if (!idPhoto) {
      errors.id_photo = "ID Photo is required. Please upload a file.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors((prev) => ({ ...prev, ...errors }));
      setLiveMessage("Please correct the errors before submitting.");
      notify.error("Please fix the highlighted fields.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setLoading(true);
    setLiveMessage("Submitting your complaint.");

    try {
      const submitData = new FormData();

      Object.entries(formData).forEach(([key, value]) => {
        submitData.append(key, value);
      });

      submitData.append("email_id", email.trim());
      submitData.append("verified_token", verifiedToken);
      submitData.append("id_photo", idPhoto);

      if (complaintDoc) {
        submitData.append("complaint_document", complaintDoc);
      }

      const response = await complaintService.submitComplaint(submitData);

      if (response.success) {
        setLiveMessage(
          `Complaint registered successfully. Complaint number: ${response.complaint_no}`,
        );

        notify.success(
          `Complaint registered! Your Complaint No: ${response.complaint_no}`,
        );

        navigate("/login", { replace: true });
      } else {
        setLiveMessage(response.message || "Failed to register complaint.");
        notify.error(response.message || "Failed to register complaint.");
      }
    } catch (err) {
      const message =
        err.response?.data?.message || "Failed to register complaint.";

      setLiveMessage(message);
      notify.error(message);
    } finally {
      setLoading(false);
    }
  };

  // Steps
  const steps = [
    {
      id: 1,
      title: "Email Verification",
      subtitle: "OTP Authentication",
    },
    {
      id: 2,
      title: "Contact Details",
      subtitle: "Residential Address",
    },
    {
      id: 3,
      title: "Complaint Details",
      subtitle: "Identity & Disclosure",
    },
  ];

  // Government portal styling
  const inputClass =
    "w-full min-h-[44px] rounded-md border border-gray-400 bg-white px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-500 transition-colors hover:border-gray-600 focus:border-[#162f6a] focus:outline-none focus:ring-2 focus:ring-[#162f6a]/25 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500";

  const labelClass = "mb-1.5 block text-sm font-semibold text-gray-800";

  const errorClass = (name) =>
    fieldErrors[name]
      ? "border-red-600 focus:border-red-700 focus:ring-red-200"
      : "";

  const sectionHeadingClass =
    "flex items-center gap-2 border-b-2 border-[#162f6a] pb-3 text-base font-bold text-[#162f6a] sm:text-lg";

  const FieldError = ({ name }) =>
    fieldErrors[name] ? (
      <p
        id={`${name}-error`}
        role="alert"
        className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-red-700"
      >
        <AlertCircle
          className="mt-0.5 h-3.5 w-3.5 shrink-0"
          aria-hidden="true"
        />
        <span>{fieldErrors[name]}</span>
      </p>
    ) : null;

  const Required = () => (
    <span className="ml-0.5 text-red-700" aria-label="required">
      *
    </span>
  );

  const SectionHeading = ({ icon: Icon, children }) => (
    <h3 className={sectionHeadingClass}>
      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      {children}
    </h3>
  );

  const FileChip = ({ file, onRemove, label, removeId }) => (
    <div className="flex flex-col gap-3 rounded-md border border-gray-300 bg-gray-50 p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#162f6a] text-white">
          <FileCheck className="h-5 w-5" aria-hidden="true" />
        </div>

        <div className="min-w-0">
          <p className="break-all text-sm font-semibold text-gray-900">
            {file.name}
          </p>
          <p className="text-xs text-gray-600">
            {label} · {(file.size / 1024).toFixed(1)} KB
          </p>
        </div>
      </div>

      <button
        id={removeId}
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${label}: ${file.name}`}
        className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 rounded-md border border-red-300 px-3 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
      >
        <X className="h-4 w-4" aria-hidden="true" />
        Remove
      </button>
    </div>
  );

  return (
    <>
      <Helmet>
        <title>Register | GIC Re Whistle-Blower Portal</title>

        <meta
          name="description"
          content="Register on the GIC Re Whistle-Blower Portal. Verify your email, provide your details and securely submit a whistleblower complaint."
        />

        <meta name="robots" content="noindex, nofollow" />

        <meta name="googlebot" content="noindex, nofollow" />

        <meta name="author" content="GIC Re" />

        <meta
          property="og:title"
          content="Register | GIC Re Whistle-Blower Portal"
        />

        <meta
          property="og:description"
          content="Secure registration for the GIC Re Whistle-Blower Portal."
        />

        <meta property="og:type" content="website" />
      </Helmet>

      <main className="min-h-screen bg-[#f3f5f8] px-3 py-5 sm:px-5 sm:py-8 lg:px-8">
        {/* Screen reader announcements */}
        <div
          className="sr-only"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {liveMessage}
        </div>

        <div className="mx-auto w-full max-w-7xl overflow-hidden border border-gray-300 bg-white shadow-sm">
          {/* Government Header */}
          <header className="border-b-4 border-[#ffc107] bg-[#162f6a] px-5 py-5 text-white sm:px-8 sm:py-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/40 bg-white/10">
                  <Building2 className="h-7 w-7" aria-hidden="true" />
                </div>

                <div>
                  <h2 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">
                    Whistleblower Registration
                  </h2>
                </div>
              </div>
            </div>
          </header>

          {/* Instructions */}
          <div className="border-b border-gray-300 bg-[#f8fafc] px-5 py-3 sm:px-8">
            <div className="flex  justify-start items-center gap-2.5">
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-[#162f6a]"
                aria-hidden="true"
              />

              <p className="text-xs leading-5 text-gray-700 sm:text-sm">
                Please complete all mandatory fields marked with an
                <span className="font-bold text-red-700"> *</span>. Ensure that
                the information provided is accurate before submitting your
                complaint.
              </p>
            </div>
          </div>

          {/* Progress */}
          <nav
            aria-label="Registration progress"
            className="border-b border-gray-300 bg-white px-4 py-5 sm:px-8"
          >
            <ol className="grid grid-cols-3 gap-2 sm:gap-5">
              {steps.map((item) => {
                const isCompleted = step > item.id;
                const isActive = step === item.id;

                return (
                  <li
                    key={item.id}
                    aria-current={isActive ? "step" : undefined}
                    className={`flex min-w-0 items-center gap-2 border-b-2 pb-3 sm:gap-3 ${
                      isActive
                        ? "border-[#162f6a]"
                        : isCompleted
                          ? "border-green-700"
                          : "border-gray-300"
                    }`}
                  >
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        isCompleted
                          ? "bg-green-700 text-white"
                          : isActive
                            ? "bg-[#162f6a] text-white"
                            : "bg-gray-200 text-gray-700"
                      }`}
                      aria-hidden="true"
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        item.id
                      )}
                    </div>

                    <div className="min-w-0">
                      <p
                        className={`text-[11px] font-bold sm:text-sm ${
                          isActive || isCompleted
                            ? "text-[#162f6a]"
                            : "text-gray-600"
                        }`}
                      >
                        <span className="sm:hidden">Step {item.id}</span>
                        <span className="hidden sm:inline">{item.title}</span>
                      </p>

                      <p className="mt-0.5 hidden text-xs text-gray-600 md:block">
                        {item.subtitle}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </nav>

          {/* Form Body */}
          <div className="p-4 sm:p-7 lg:p-9">
            {/* STEP 1 */}
            {step === 1 && (
              <section
                aria-labelledby="step-heading"
                className="mx-auto max-w-lg py-5 sm:py-8"
              >
                <div className="mb-7 text-center">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#eaf0fa] text-[#162f6a]">
                    <Mail className="h-6 w-6" aria-hidden="true" />
                  </div>

                  <h2
                    id="step-heading"
                    ref={stepHeadingRef}
                    tabIndex={-1}
                    className="text-xl font-bold text-[#162f6a]  sm:text-2xl"
                  >
                    Email Address Verification
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-gray-600">
                    Enter your email address. A one-time password (OTP) will be
                    sent to verify your email.
                  </p>
                </div>

                <div className="space-y-5">
                  <div>
                    <label htmlFor="email" className={labelClass}>
                      Email Address <Required />
                    </label>

                    <div className="relative">
                      <Mail
                        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500"
                        aria-hidden="true"
                      />

                      <input
                        {...{
                          id: "email",
                          "aria-invalid": fieldErrors.email ? "true" : "false",
                          "aria-describedby": fieldErrors.email
                            ? "email-error"
                            : "email-help",
                        }}
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);

                          if (fieldErrors.email) {
                            clearFieldError("email");
                          }
                        }}
                        onBlur={(e) => {
                          const error = validateEmail(e.target.value);

                          if (error) setFieldError("email", error);
                        }}
                        disabled={loading || !!otpToken}
                        required
                        autoComplete="email"
                        maxLength={254}
                        className={`${inputClass} pl-10 ${errorClass("email")}`}
                        placeholder="Enter your email address"
                      />
                    </div>

                    {!fieldErrors.email && (
                      <p
                        id="email-help"
                        className="mt-1.5 text-xs text-gray-600"
                      >
                        Example: name@example.com
                      </p>
                    )}

                    <FieldError name="email" />
                  </div>

                  {!otpToken ? (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={loading || !email.trim()}
                      className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-md bg-[#162f6a] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#214aab] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162f6a] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {loading ? (
                        <>
                          <Loader2
                            className="h-4 w-4 animate-spin"
                            aria-hidden="true"
                          />
                          Sending OTP...
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" aria-hidden="true" />
                          Send Verification OTP
                        </>
                      )}
                    </button>
                  ) : (
                    <div className="space-y-5 border-t border-gray-200 pt-5">
                      <div className="rounded-md border border-green-300 bg-green-50 p-3">
                        <div className="flex items-start gap-2">
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-green-700"
                            aria-hidden="true"
                          />

                          <div>
                            <p className="text-sm font-bold text-green-800">
                              Verification OTP Sent
                            </p>

                            <p className="mt-1 break-all text-xs text-green-800">
                              Please check your email for the 6-digit
                              verification code.
                            </p>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="otp" className={labelClass}>
                          Enter 6-Digit OTP <Required />
                        </label>

                        <input
                          {...fieldA11y("otp")}
                          type="text"
                          value={otp}
                          onChange={(e) => {
                            setOtp(
                              e.target.value.replace(/\D/g, "").slice(0, 6),
                            );

                            if (fieldErrors.otp) {
                              clearFieldError("otp");
                            }
                          }}
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          maxLength={6}
                          required
                          className={`${inputClass} text-center text-lg font-bold tracking-[0.5em] ${errorClass("otp")}`}
                          placeholder="000000"
                          aria-label="Enter the six digit verification OTP"
                        />

                        <FieldError name="otp" />
                      </div>

                      <button
                        type="button"
                        onClick={handleVerifyOtp}
                        disabled={loading || otp.length !== 6}
                        className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-md bg-[#162f6a] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#214aab] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162f6a] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {loading ? (
                          <>
                            <Loader2
                              className="h-4 w-4 animate-spin"
                              aria-hidden="true"
                            />
                            Verifying OTP...
                          </>
                        ) : (
                          <>
                            <CheckCircle2
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                            Verify & Proceed
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleChangeEmail}
                        disabled={loading}
                        className="min-h-[40px] w-full text-center text-sm font-semibold text-[#162f6a] underline underline-offset-4 hover:text-[#214aab] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162f6a] focus-visible:ring-offset-2 disabled:opacity-50"
                      >
                        Change email address
                      </button>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* STEP 2 */}
            {step === 2 && (
              <form
                onSubmit={handleNext}
                aria-labelledby="step-heading"
                noValidate
                className="space-y-7"
              >
                <div className="flex flex-col justify-between gap-2 border-b border-gray-200 pb-4 sm:flex-row sm:items-center">
                  <h2
                    id="step-heading"
                    ref={stepHeadingRef}
                    tabIndex={-1}
                    className="flex items-center gap-2 text-lg font-bold text-[#162f6a] outline-none focus-visible:ring-2 focus-visible:ring-[#162f6a]"
                  >
                    <MapPin className="h-5 w-5" aria-hidden="true" />
                    Contact & Residential Address
                  </h2>

                  <p className="text-xs text-gray-600">
                    Fields marked with <Required /> are mandatory.
                  </p>
                </div>

                {/* Contact */}
                <section aria-label="Contact information">
                  <div className="mb-4">
                    <h3 className="text-sm font-bold text-gray-800">
                      Contact Information
                    </h3>
                    <p className="mt-1 text-xs text-gray-600">
                      Provide your verified email and contact details.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label htmlFor="verified-email" className={labelClass}>
                        Verified Email Address
                      </label>

                      <input
                        id="verified-email"
                        type="email"
                        value={email}
                        readOnly
                        aria-readonly="true"
                        className={`${inputClass} bg-gray-100`}
                      />
                    </div>

                    <div>
                      <label htmlFor="mobile_no" className={labelClass}>
                        Mobile Number <Required />
                      </label>

                      <input
                        {...fieldA11y("mobile_no")}
                        type="tel"
                        name="mobile_no"
                        value={formData.mobile_no}
                        onChange={handleChange}
                        onBlur={(e) => {
                          const error = validateMobile(e.target.value);
                          if (error) setFieldError("mobile_no", error);
                        }}
                        maxLength={10}
                        inputMode="numeric"
                        autoComplete="tel-national"
                        required
                        className={`${inputClass} ${errorClass("mobile_no")}`}
                        placeholder="10-digit mobile number"
                      />

                      <FieldError name="mobile_no" />
                    </div>

                    <div>
                      <label htmlFor="landline_no" className={labelClass}>
                        Landline Number
                      </label>

                      <input
                        {...fieldA11y("landline_no")}
                        type="tel"
                        name="landline_no"
                        value={formData.landline_no}
                        onChange={handleChange}
                        onBlur={(e) => {
                          const error = validateLandline(e.target.value);
                          if (error) setFieldError("landline_no", error);
                        }}
                        autoComplete="tel"
                        className={`${inputClass} ${errorClass("landline_no")}`}
                        placeholder="Optional"
                      />

                      <FieldError name="landline_no" />
                    </div>
                  </div>
                </section>

                {/* Address */}
                <section aria-label="Residential address">
                  <div className="mb-4">
                    <h3 className="text-sm font-bold text-gray-800">
                      Residential Address
                    </h3>
                    <p className="mt-1 text-xs text-gray-600">
                      Enter your complete residential address.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {[
                      [
                        "address_line1",
                        "Address Line 1",
                        "House / Flat / Building",
                      ],
                      [
                        "address_line2",
                        "Address Line 2",
                        "Street / Sector / Area",
                      ],
                      [
                        "address_line3",
                        "Address Line 3",
                        "Landmark (Optional)",
                      ],
                    ].map(([name, label, placeholder]) => (
                      <div key={name}>
                        <label htmlFor={name} className={labelClass}>
                          {label}
                        </label>

                        <input
                          id={name}
                          type="text"
                          name={name}
                          value={formData[name]}
                          onChange={handleChange}
                          autoComplete="street-address"
                          className={inputClass}
                          placeholder={placeholder}
                        />
                      </div>
                    ))}
                  </div>
                </section>

                {/* Location */}
                <section aria-label="Location details">
                  <div className="mb-4">
                    <h3 className="text-sm font-bold text-gray-800">
                      Location Details
                    </h3>
                    <p className="mt-1 text-xs text-gray-600">
                      Select your state, district and city.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label htmlFor="state_id" className={labelClass}>
                        State <Required />
                      </label>

                      <select
                        {...fieldA11y("state_id")}
                        name="state_id"
                        value={formData.state_id}
                        onChange={handleStateChange}
                        required
                        className={`${inputClass} ${errorClass("state_id")}`}
                      >
                        <option value="">Select State</option>

                        {states.map((state) => (
                          <option key={state.id} value={state.id}>
                            {state.state_name}
                          </option>
                        ))}
                      </select>

                      <FieldError name="state_id" />
                    </div>

                    <div>
                      <label htmlFor="district_id" className={labelClass}>
                        District <Required />
                      </label>

                      <select
                        {...fieldA11y("district_id")}
                        name="district_id"
                        value={formData.district_id}
                        onChange={handleDistrictChange}
                        disabled={!formData.state_id}
                        required
                        className={`${inputClass} ${errorClass("district_id")}`}
                      >
                        <option value="">Select District</option>

                        {districts.map((district) => (
                          <option key={district.id} value={district.id}>
                            {district.district_name}
                          </option>
                        ))}
                      </select>

                      <FieldError name="district_id" />
                    </div>

                    <div>
                      <label htmlFor="pincode" className={labelClass}>
                        PIN Code <Required />
                      </label>

                      <input
                        {...fieldA11y("pincode")}
                        type="text"
                        name="pincode"
                        value={formData.pincode}
                        onChange={handleChange}
                        onBlur={(e) => {
                          const error = validatePincode(e.target.value);
                          if (error) setFieldError("pincode", error);
                        }}
                        maxLength={6}
                        inputMode="numeric"
                        autoComplete="postal-code"
                        required
                        placeholder="6-digit PIN Code"
                        className={`${inputClass} ${errorClass("pincode")}`}
                      />

                      <FieldError name="pincode" />
                    </div>

                    <div>
                      <label htmlFor="city_id" className={labelClass}>
                        City / Town <Required />
                      </label>

                      <select
                        {...fieldA11y("city_id")}
                        name="city_id"
                        value={formData.city_id}
                        onChange={handleCityChange}
                        disabled={!formData.district_id}
                        required
                        className={`${inputClass} ${errorClass("city_id")}`}
                      >
                        <option value="">Select City</option>

                        {cities.map((city) => (
                          <option key={city.id} value={city.id}>
                            {city.city_name}
                          </option>
                        ))}

                        <option value="0">Other</option>
                      </select>

                      <FieldError name="city_id" />
                    </div>

                    {formData.city_id === "0" && (
                      <div className="md:col-span-1 lg:col-span-2">
                        <label htmlFor="city_name" className={labelClass}>
                          Specify City Name <Required />
                        </label>

                        <input
                          {...fieldA11y("city_name")}
                          type="text"
                          name="city_name"
                          value={formData.city_name}
                          onChange={handleChange}
                          required
                          className={`${inputClass} ${errorClass("city_name")}`}
                          placeholder="Enter your city or town name"
                        />

                        <FieldError name="city_name" />
                      </div>
                    )}
                  </div>
                </section>

                {/* Actions */}
                <div className="flex flex-col-reverse justify-between gap-3 border-t border-gray-200 pt-6 sm:flex-row">
                  <button
                    type="button"
                    onClick={handlePrevious}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-[#162f6a] px-5 py-2.5 text-sm font-bold text-[#162f6a] transition-colors hover:bg-[#eef2fa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162f6a] focus-visible:ring-offset-2"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Previous
                  </button>

                  <button
                    type="submit"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-[#162f6a] px-7 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#214aab] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162f6a] focus-visible:ring-offset-2"
                  >
                    Next Step
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </form>
            )}

            {/* STEP 3 */}
            {step === 3 && (
              <form
                onSubmit={handleFullSubmit}
                aria-labelledby="step-heading"
                noValidate
                className="space-y-8"
              >
                {/* Personal Details */}
                <section className="space-y-5">
                  <div>
                    <h2
                      id="step-heading"
                      ref={stepHeadingRef}
                      tabIndex={-1}
                      className={
                        sectionHeadingClass +
                        " outline-none focus-visible:ring-2 focus-visible:ring-[#162f6a]"
                      }
                    >
                      <UserCheck className="h-5 w-5" aria-hidden="true" />
                      Personal & Identity Verification
                    </h2>

                    <p className="mt-2 text-xs text-gray-600">
                      Provide your personal information and valid identity
                      proof.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label htmlFor="first_name" className={labelClass}>
                        First Name <Required />
                      </label>

                      <input
                        {...fieldA11y("first_name")}
                        type="text"
                        name="first_name"
                        value={formData.first_name}
                        onChange={handleChange}
                        required
                        autoComplete="given-name"
                        className={`${inputClass} ${errorClass("first_name")}`}
                        placeholder="Enter first name"
                      />

                      <FieldError name="first_name" />
                    </div>

                    <div>
                      <label htmlFor="middle_name" className={labelClass}>
                        Middle Name
                      </label>

                      <input
                        id="middle_name"
                        type="text"
                        name="middle_name"
                        value={formData.middle_name}
                        onChange={handleChange}
                        autoComplete="additional-name"
                        className={inputClass}
                        placeholder="Optional"
                      />
                    </div>

                    <div>
                      <label htmlFor="last_name" className={labelClass}>
                        Last Name <Required />
                      </label>

                      <input
                        {...fieldA11y("last_name")}
                        type="text"
                        name="last_name"
                        value={formData.last_name}
                        onChange={handleChange}
                        required
                        autoComplete="family-name"
                        className={`${inputClass} ${errorClass("last_name")}`}
                        placeholder="Enter last name"
                      />

                      <FieldError name="last_name" />
                    </div>

                    <div>
                      <label htmlFor="gender" className={labelClass}>
                        Gender <Required />
                      </label>

                      <select
                        id="gender"
                        name="gender"
                        value={formData.gender}
                        onChange={handleChange}
                        required
                        className={inputClass}
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Transgender">Transgender</option>
                        <option value="Does Not Wish To Say">
                          Does Not Wish To Say
                        </option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="dob" className={labelClass}>
                        Date of Birth <Required />
                      </label>

                      <input
                        {...fieldA11y("dob")}
                        type="date"
                        name="dob"
                        value={formData.dob}
                        max={getLocalDate()}
                        onChange={handleChange}
                        onBlur={(e) => {
                          const error = validateDOB(e.target.value);
                          if (error) setFieldError("dob", error);
                        }}
                        required
                        autoComplete="bday"
                        className={`${inputClass} ${errorClass("dob")}`}
                      />

                      <FieldError name="dob" />
                    </div>

                    <div>
                      <label htmlFor="id_type" className={labelClass}>
                        Identity Type <Required />
                      </label>

                      <select
                        id="id_type"
                        name="id_type"
                        value={formData.id_type}
                        onChange={(e) => {
                          setFormData((prev) => ({
                            ...prev,
                            id_type: e.target.value,
                            id_number: "",
                          }));

                          clearFieldError("id_number");
                        }}
                        required
                        className={inputClass}
                      >
                        <option value="Adhar Number">Aadhaar Number</option>
                        <option value="PAN Number">PAN Number</option>
                        <option value="Passport Number">Passport Number</option>
                        <option value="VoterID Number">Voter ID Number</option>
                        <option value="Employee ID">Employee ID</option>
                      </select>
                    </div>

                    <div className="md:col-span-2 lg:col-span-3">
                      <label htmlFor="id_number" className={labelClass}>
                        {formData.id_type} <Required />
                      </label>

                      <input
                        {...fieldA11y("id_number")}
                        type="text"
                        name="id_number"
                        value={formData.id_number}
                        onChange={handleChange}
                        onBlur={(e) => {
                          const error = validateIdNumber(
                            formData.id_type,
                            e.target.value,
                          );

                          if (error) setFieldError("id_number", error);
                        }}
                        required
                        autoComplete="off"
                        className={`${inputClass} ${errorClass("id_number")}`}
                        placeholder={`Enter your ${formData.id_type}`}
                      />

                      <FieldError name="id_number" />
                    </div>

                    {/* ID Photo */}
                    <div className="md:col-span-2 lg:col-span-3">
                      <label className={labelClass}>
                        Upload Identity Proof <Required />
                      </label>

                      <p className="mb-3 text-xs text-gray-600">
                        Accepted formats: JPG, JPEG, PNG and PDF. Maximum file
                        size: 1 MB.
                      </p>

                      {!idPhoto ? (
                        <div
                          className={`rounded-md border-2 border-dashed p-5 text-center transition-colors ${
                            fieldErrors.id_photo
                              ? "border-red-600 bg-red-50"
                              : "border-gray-400 bg-gray-50 hover:border-[#162f6a] hover:bg-blue-50/30"
                          }`}
                        >
                          <Upload
                            className="mx-auto mb-2 h-7 w-7 text-[#162f6a]"
                            aria-hidden="true"
                          />

                          <label
                            htmlFor="id-photo-upload"
                            className="inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-md border border-[#162f6a] bg-white px-4 py-2 text-sm font-bold text-[#162f6a] hover:bg-[#eef2fa] focus-within:ring-2 focus-within:ring-[#162f6a] focus-within:ring-offset-2"
                          >
                            Choose Identity Document
                          </label>

                          <input
                            id="id-photo-upload"
                            type="file"
                            accept=".jpg,.jpeg,.png,.pdf"
                            className="sr-only"
                            aria-invalid={
                              fieldErrors.id_photo ? "true" : "false"
                            }
                            aria-describedby={
                              fieldErrors.id_photo
                                ? "id_photo-error"
                                : "id-photo-help"
                            }
                            onChange={(e) =>
                              handleFileChange(
                                e,
                                setIdPhoto,
                                [
                                  "image/jpeg",
                                  "image/png",
                                  "application/pdf",
                                  ".jpg",
                                  ".jpeg",
                                  ".png",
                                  ".pdf",
                                ],
                                1,
                                "ID Proof",
                                "id_photo",
                              )
                            }
                          />

                          <p
                            id="id-photo-help"
                            className="mt-2 text-xs text-gray-600"
                          >
                            JPG, JPEG, PNG or PDF (Maximum 1 MB)
                          </p>
                        </div>
                      ) : (
                        <FileChip
                          file={idPhoto}
                          label="Identity Proof"
                          removeId="remove-id-photo"
                          onRemove={() => {
                            setIdPhoto(null);
                            clearFieldError("id_photo");
                            setLiveMessage("Identity document removed.");
                          }}
                        />
                      )}

                      <FieldError name="id_photo" />
                    </div>
                  </div>
                </section>

                {/* Complaint Details */}
                <section className="space-y-5">
                  <div>
                    <SectionHeading icon={FileText}>
                      Complaint & Disclosure Details
                    </SectionHeading>

                    <p className="mt-2 text-xs text-gray-600">
                      Provide the relevant information regarding the disclosure
                      and complaint.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div>
                      <label
                        htmlFor="eligibility_of_whistle_blower"
                        className={labelClass}
                      >
                        Eligibility of Whistleblower <Required />
                      </label>

                      <select
                        id="eligibility_of_whistle_blower"
                        name="eligibility_of_whistle_blower"
                        value={formData.eligibility_of_whistle_blower}
                        onChange={handleChange}
                        required
                        className={inputClass}
                      >
                        <option value="Employee">Employee</option>
                        <option value="Director of the Corporation">
                          Director of the Corporation
                        </option>
                        <option value="Trainee">Trainee</option>
                        <option value="Auditor">Auditor</option>
                        <option value="Vendor">Vendor</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="sr_number" className={labelClass}>
                        SR Number <Required />
                      </label>

                      <input
                        {...fieldA11y("sr_number")}
                        type="text"
                        name="sr_number"
                        value={formData.sr_number}
                        onChange={handleChange}
                        required
                        className={`${inputClass} ${errorClass("sr_number")}`}
                        placeholder="Enter SR Number"
                      />

                      <FieldError name="sr_number" />
                    </div>

                    <div>
                      <label
                        htmlFor="determinationof_vigilance_angle_id"
                        className={labelClass}
                      >
                        Vigilance Angle <Required />
                      </label>

                      <select
                        {...fieldA11y("determinationof_vigilance_angle_id")}
                        name="determinationof_vigilance_angle_id"
                        value={formData.determinationof_vigilance_angle_id}
                        onChange={handleChange}
                        required
                        className={`${inputClass} ${errorClass("determinationof_vigilance_angle_id")}`}
                      >
                        <option value="">Select Vigilance Angle</option>

                        {angles.map((angle) => (
                          <option key={angle.id} value={angle.id}>
                            {angle.name}
                          </option>
                        ))}
                      </select>

                      <FieldError name="determinationof_vigilance_angle_id" />
                    </div>

                    <div>
                      <label
                        htmlFor="disclosure_against"
                        className={labelClass}
                      >
                        Disclosure Against <Required />
                      </label>

                      <select
                        {...fieldA11y("disclosure_against")}
                        name="disclosure_against"
                        value={formData.disclosure_against}
                        onChange={handleChange}
                        required
                        className={`${inputClass} ${errorClass("disclosure_against")}`}
                      >
                        <option value="">Select Disclosure Against</option>

                        {disclosures.map((disclosure) => (
                          <option key={disclosure.id} value={disclosure.id}>
                            {disclosure.name}
                          </option>
                        ))}
                      </select>

                      <FieldError name="disclosure_against" />
                    </div>

                    {/* Complaint Description */}
                    <div className="md:col-span-2">
                      <label
                        htmlFor="complaint_description"
                        className={labelClass}
                      >
                        Complaint Description <Required />
                      </label>

                      <textarea
                        {...fieldA11y("complaint_description")}
                        name="complaint_description"
                        value={formData.complaint_description}
                        onChange={handleChange}
                        rows={5}
                        maxLength={10000}
                        required
                        className={`${inputClass} min-h-[130px] resize-y ${errorClass("complaint_description")}`}
                        placeholder="Describe the incident, dates, location and relevant facts in detail..."
                      />

                      <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                        <FieldError name="complaint_description" />

                        <span
                          className="ml-auto text-xs text-gray-600"
                          aria-live="polite"
                          aria-atomic="true"
                        >
                          {formData.complaint_description.length} / 10000
                          characters
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-gray-600">
                        Minimum 20 characters required.
                      </p>
                    </div>

                    {/* Remarks */}
                    <div className="md:col-span-2">
                      <label htmlFor="remarks" className={labelClass}>
                        Additional Remarks
                        <span className="ml-1 font-normal text-gray-500">
                          (Optional)
                        </span>
                      </label>

                      <textarea
                        id="remarks"
                        name="remarks"
                        value={formData.remarks}
                        onChange={handleChange}
                        rows={3}
                        maxLength={5000}
                        className={`${inputClass} min-h-[90px] resize-y`}
                        placeholder="Enter any additional notes or context..."
                      />
                    </div>

                    {/* Supporting Document */}
                    <div className="md:col-span-2">
                      <label className={labelClass}>
                        Supporting Complaint Document
                        <span className="ml-1 font-normal text-gray-500">
                          (Optional)
                        </span>
                      </label>

                      <p className="mb-3 text-xs text-gray-600">
                        Upload supporting documents in PDF format. Maximum file
                        size: 1 MB.
                      </p>

                      {!complaintDoc ? (
                        <div
                          className={`rounded-md border-2 border-dashed p-5 text-center transition-colors ${
                            fieldErrors.complaint_document
                              ? "border-red-600 bg-red-50"
                              : "border-gray-400 bg-gray-50 hover:border-[#162f6a] hover:bg-blue-50/30"
                          }`}
                        >
                          <Upload
                            className="mx-auto mb-2 h-7 w-7 text-[#162f6a]"
                            aria-hidden="true"
                          />

                          <label
                            htmlFor="complaint-document-upload"
                            className="inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-md border border-[#162f6a] bg-white px-4 py-2 text-sm font-bold text-[#162f6a] hover:bg-[#eef2fa] focus-within:ring-2 focus-within:ring-[#162f6a] focus-within:ring-offset-2"
                          >
                            Choose Supporting PDF
                          </label>

                          <input
                            id="complaint-document-upload"
                            type="file"
                            accept=".pdf,application/pdf"
                            className="sr-only"
                            aria-invalid={
                              fieldErrors.complaint_document ? "true" : "false"
                            }
                            aria-describedby={
                              fieldErrors.complaint_document
                                ? "complaint_document-error"
                                : "complaint-document-help"
                            }
                            onChange={(e) =>
                              handleFileChange(
                                e,
                                setComplaintDoc,
                                ["application/pdf", ".pdf"],
                                1,
                                "Complaint Document",
                                "complaint_document",
                              )
                            }
                          />

                          <p
                            id="complaint-document-help"
                            className="mt-2 text-xs text-gray-600"
                          >
                            PDF only (Maximum 1 MB)
                          </p>
                        </div>
                      ) : (
                        <FileChip
                          file={complaintDoc}
                          label="Supporting Document"
                          removeId="remove-complaint-document"
                          onRemove={() => {
                            setComplaintDoc(null);
                            clearFieldError("complaint_document");
                            setLiveMessage("Supporting document removed.");
                          }}
                        />
                      )}

                      <FieldError name="complaint_document" />
                    </div>
                  </div>
                </section>

                {/* Confidentiality Note */}
                <div className="border border-[#c5d1e5] bg-[#f4f7fc] p-4">
                  <div className="flex items-start gap-3">
                    <ShieldCheck
                      className="mt-0.5 h-5 w-5 shrink-0 text-[#162f6a]"
                      aria-hidden="true"
                    />

                    <div>
                      <h3 className="text-sm font-bold text-[#162f6a]">
                        Confidentiality Notice
                      </h3>

                      <p className="mt-1 text-xs leading-5 text-gray-700">
                        Please verify all information and uploaded documents
                        before submitting. Your complaint will be processed
                        according to the applicable departmental procedures.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Submit Actions */}
                <div className="flex flex-col-reverse justify-between gap-3 border-t border-gray-200 pt-6 sm:flex-row">
                  <button
                    type="button"
                    onClick={handlePrevious}
                    disabled={loading}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-[#162f6a] px-5 py-2.5 text-sm font-bold text-[#162f6a] transition-colors hover:bg-[#eef2fa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162f6a] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Previous
                  </button>

                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-md bg-[#162f6a] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#214aab] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162f6a] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:px-9"
                  >
                    {loading ? (
                      <>
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                        Submitting Complaint...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Submit Complaint
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}

            {/* Footer */}
            <footer className="mt-9 border-t border-gray-200 pt-5">
              <div className="flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left">
                <p className="text-xs text-gray-600">
                  Already registered?{" "}
                  <Link
                    to="/login"
                    className="font-bold text-[#162f6a] underline underline-offset-4 hover:text-[#214aab] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162f6a] focus-visible:ring-offset-2"
                  >
                    Login here
                  </Link>
                </p>

                <p className="flex items-center gap-1.5 text-xs text-gray-600">
                  <Lock
                    className="h-3.5 w-3.5 text-green-700"
                    aria-hidden="true"
                  />
                  Secure Government Portal
                </p>
              </div>

              <div className="mt-4 border-t border-gray-100 pt-3 text-center">
                <p className="text-[11px] leading-5 text-gray-500">
                  Please use the latest version of your browser for the best
                  experience. All rights reserved.
                </p>
              </div>
            </footer>
          </div>
        </div>
      </main>
    </>
  );
};

export default Registration;
