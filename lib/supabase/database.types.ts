export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Table<Row, Required extends keyof Row = never> = {
  Row: Row;
  Insert: Pick<Row, Required> & Partial<Omit<Row, Required>>;
  Update: Partial<Row>;
  Relationships: [];
};

type Profile = {
  id: string;
  role: Database["public"]["Enums"]["user_role"] | null;
  is_admin: boolean;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
};

type Dealer = {
  profile_id: string;
  business_name: string;
  kind: "dealer" | "owner" | "agency";
  cnic_verified: boolean;
  status: "pending" | "approved" | "suspended";
  about: string | null;
  response_minutes: number | null;
  created_at: string;
  updated_at: string;
};

type DealerMember = {
  dealer_id: string;
  profile_id: string;
  role: "owner" | "agent";
  created_at: string;
};

type Listing = {
  id: string;
  dealer_id: string;
  title: string;
  type: Database["public"]["Enums"]["property_type"];
  area_id: string;
  rent: number;
  advance: number;
  beds: number;
  baths: number;
  size_text: string | null;
  furnishing: Database["public"]["Enums"]["furnishing"];
  allowed_for: string[];
  amenities: string[];
  about: string | null;
  status: Database["public"]["Enums"]["listing_status"];
  featured_until: string | null;
  views: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

type ActiveListing = Omit<Listing, "status">;

export type Database = {
  public: {
    Tables: {
      profiles: Table<Profile, "id">;
      dealers: Table<Dealer, "profile_id" | "business_name" | "kind">;
      lister_verification_documents: Table<{
        dealer_id: string;
        storage_path: string;
        back_storage_path: string | null;
        portrait_storage_path: string | null;
        created_at: string;
        updated_at: string;
      }, "dealer_id" | "storage_path">;
      cnic_verifications: Table<{
        profile_id: string;
        cnic_number: string;
        cnic_fingerprint: string;
        full_name: string | null;
        father_name: string | null;
        date_of_birth: string | null;
        gender: string | null;
        current_address: string | null;
        permanent_address: string | null;
        front_storage_path: string;
        back_storage_path: string;
        portrait_storage_path: string;
        verified_at: string;
        created_at: string;
        updated_at: string;
      }, "profile_id" | "cnic_number" | "cnic_fingerprint" | "front_storage_path" | "back_storage_path" | "portrait_storage_path" | "verified_at">;
      dealer_members: Table<DealerMember, "dealer_id" | "profile_id" | "role">;
      packages: Table<{
        code: "starter" | "standard" | "pro" | "agency";
        name: string;
        price_month: number;
        listings_limit: number | null;
        boosts_limit: number;
        seats: number;
        created_at: string;
      }, "code" | "name" | "price_month" | "boosts_limit">;
      subscriptions: Table<{
        id: string;
        dealer_id: string;
        package_code: "starter" | "standard" | "pro" | "agency";
        status: "pending" | "active" | "expired" | "cancelled";
        period_start: string;
        period_end: string;
        created_at: string;
      }, "dealer_id" | "package_code" | "status" | "period_start" | "period_end">;
      dealer_usage: Table<{
        dealer_id: string;
        period_start: string;
        listings_used: number;
        boosts_used: number;
        extra_listings: number;
        extra_boosts: number;
        updated_at: string;
      }, "dealer_id" | "period_start">;
      payments: Table<{
        id: string;
        dealer_id: string;
        kind: "package" | "extra_listing" | "extra_boost";
        package_code: "starter" | "standard" | "pro" | "agency" | null;
        quantity: number;
        period_months: number;
        amount: number;
        method: "jazzcash" | "easypaisa" | "bank_transfer";
        receipt_path: string;
        status: Database["public"]["Enums"]["payment_status"];
        reviewed_by: string | null;
        review_note: string | null;
        created_at: string;
        reviewed_at: string | null;
      }, "dealer_id" | "kind" | "amount" | "method" | "receipt_path">;
      areas: Table<{
        id: string;
        city: string;
        name: string;
        slug: string;
        created_at: string;
      }, "name" | "slug">;
      listings: Table<Listing, "dealer_id" | "title" | "type" | "area_id" | "rent">;
      listing_private_details: Table<{
        listing_id: string;
        address_line: string;
        lat: number | null;
        lng: number | null;
        updated_at: string;
      }, "listing_id" | "address_line">;
      listing_photos: Table<{
        id: string;
        listing_id: string;
        path: string;
        sort: number;
        taken_at: string | null;
        created_at: string;
      }, "listing_id" | "path">;
      listing_photo_capture_metadata: Table<{
        photo_id: string;
        lat: number | null;
        lng: number | null;
        captured_at: string | null;
        created_at: string;
      }, "photo_id">;
      saved_listings: Table<{
        tenant_id: string;
        listing_id: string;
        created_at: string;
      }, "tenant_id" | "listing_id">;
      visit_slots: Table<{
        id: string;
        dealer_id: string;
        starts_at: string;
        ends_at: string;
        is_booked: boolean;
        created_at: string;
      }, "dealer_id" | "starts_at" | "ends_at">;
      visits: Table<{
        id: string;
        listing_id: string;
        tenant_id: string;
        dealer_id: string;
        slot_id: string;
        note: string | null;
        status: Database["public"]["Enums"]["visit_status"];
        created_at: string;
        updated_at: string;
      }, "listing_id" | "tenant_id" | "dealer_id" | "slot_id">;
      enquiries: Table<{
        id: string;
        listing_id: string;
        dealer_id: string;
        tenant_id: string;
        kind: Database["public"]["Enums"]["enquiry_kind"];
        state: "new" | "handled";
        created_at: string;
      }, "listing_id" | "dealer_id" | "tenant_id" | "kind">;
      reports: Table<{
        id: string;
        listing_id: string;
        reporter_id: string;
        reason: "already_rented" | "photos_mismatch" | "wrong_price" | "fake_dealer" | "other";
        note: string | null;
        status: "open" | "resolved";
        created_at: string;
        resolved_at: string | null;
      }, "listing_id" | "reporter_id" | "reason">;
      listing_views: Table<{
        listing_id: string;
        viewer_key: string;
        first_seen_at: string;
      }, "listing_id" | "viewer_key">;
    };
    Views: {
      active_listings: {
        Row: ActiveListing;
        Relationships: [];
      };
    };
    Functions: {
      create_dealer_profile: {
        Args: {
          p_business_name: string;
          p_kind: string;
          p_phone: string;
          p_verification_document_path: string;
          p_about?: string | null;
        };
        Returns: string;
      };
      update_my_profile: {
        Args: {
          p_full_name: string;
          p_phone: string;
          p_business_name?: string | null;
          p_about?: string | null;
        };
        Returns: undefined;
      };
      update_lister_verification: {
        Args: { p_phone: string; p_verification_document_path: string };
        Returns: undefined;
      };
      save_my_lister_verification_document: {
        Args: { p_verification_document_path: string };
        Returns: undefined;
      };
      publish_listing: { Args: { p_listing_id: string }; Returns: undefined };
      mark_listing_rented: { Args: { p_listing_id: string }; Returns: undefined };
      update_listing: { Args: { p_listing_id: string; p_listing: Json; p_address_line: string; p_photos: Json }; Returns: undefined };
      request_listing_contact: { Args: { p_listing_id: string; p_kind: Database["public"]["Enums"]["enquiry_kind"]; p_phone: string }; Returns: string };
      boost_listing: { Args: { p_listing_id: string }; Returns: string };
      book_visit: {
        Args: { p_slot_id: string; p_listing_id: string; p_note?: string };
        Returns: string;
      };
      respond_to_visit: {
        Args: { p_visit_id: string; p_status: Database["public"]["Enums"]["visit_status"] };
        Returns: undefined;
      };
      mark_enquiry_handled: {
        Args: { p_enquiry_id: string };
        Returns: undefined;
      };
      review_dealer: { Args: { p_dealer_id: string; p_approve: boolean }; Returns: undefined };
      complete_cnic_verification: {
        Args: {
          p_profile_id: string;
          p_cnic_number: string;
          p_cnic_fingerprint: string;
          p_full_name: string | null;
          p_father_name: string | null;
          p_date_of_birth: string | null;
          p_gender: string | null;
          p_current_address: string | null;
          p_permanent_address: string | null;
          p_front_storage_path: string;
          p_back_storage_path: string;
          p_portrait_storage_path: string;
        };
        Returns: undefined;
      };
      lister_has_verified_cnic: { Args: { p_profile_id: string }; Returns: boolean };
      increment_views: { Args: { p_listing_id: string; p_viewer_key: string }; Returns: boolean };
    };
    Enums: {
      user_role: "tenant" | "dealer" | "admin";
      property_type: "house" | "portion" | "flat" | "room" | "hostel";
      furnishing: "unfurnished" | "semi" | "furnished";
      listing_status: "draft" | "active" | "rented" | "hidden" | "removed";
      visit_status: "pending" | "confirmed" | "declined" | "cancelled" | "done";
      enquiry_kind: "call" | "whatsapp" | "visit";
      payment_status: "pending" | "approved" | "rejected";
    };
    CompositeTypes: { [_ in never]: never };
  };
};
