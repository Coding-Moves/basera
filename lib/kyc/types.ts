export type CnicVerificationCode =
  | "MISSING_SIDE"
  | "BLURRY_IMAGE"
  | "INVALID_SIDES"
  | "DUPLICATE_CNIC"
  | "CNIC_UNREADABLE"
  | "INVALID_FILE"
  | "FIELDS_UNREADABLE"
  | "PROCESSING_FAILED";

export type CnicVerificationStep =
  | "uploading"
  | "normalizing_files"
  | "checking_blur"
  | "verifying_both_sides"
  | "extracting_fields"
  | "checking_uniqueness"
  | "completed"
  | "failed";

export type CnicFields = {
  cnicNumber: string;
  fullName: string;
  fatherName: string;
  dateOfBirth: string;
  gender: string;
  currentAddress: string;
  permanentAddress: string;
};

export type CnicVerificationResult = {
  frontStoragePath: string;
  backStoragePath: string;
  portraitStoragePath: string;
  portraitUrl: string;
  fields: CnicFields;
};

export type CnicVerificationEvent = {
  step: CnicVerificationStep;
  state?: "started" | "completed";
  code?: CnicVerificationCode;
  message?: string;
  result?: CnicVerificationResult;
};
