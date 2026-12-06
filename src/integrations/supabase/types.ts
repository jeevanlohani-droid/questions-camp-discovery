export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      admin_agent_drafts: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          body: string
          brief: string
          created_at: string
          created_by: string
          id: string
          kind: string
          provider_message_id: string | null
          recipient: string | null
          send_after: string | null
          send_error: string | null
          sent_at: string | null
          status: string
          subject: string | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          body: string
          brief: string
          created_at?: string
          created_by: string
          id?: string
          kind: string
          provider_message_id?: string | null
          recipient?: string | null
          send_after?: string | null
          send_error?: string | null
          sent_at?: string | null
          status?: string
          subject?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          body?: string
          brief?: string
          created_at?: string
          created_by?: string
          id?: string
          kind?: string
          provider_message_id?: string | null
          recipient?: string | null
          send_after?: string | null
          send_error?: string | null
          sent_at?: string | null
          status?: string
          subject?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_agent_drafts_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_agent_drafts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_requests: {
        Row: {
          child_age: number | null
          child_name: string
          contact_email: string
          created_at: string
          family_id: string
          id: string
          listing_id: string
          message: string | null
          provider_id: string
          provider_note: string | null
          status: string
          student_record_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          child_age?: number | null
          child_name: string
          contact_email: string
          created_at?: string
          family_id: string
          id?: string
          listing_id: string
          message?: string | null
          provider_id: string
          provider_note?: string | null
          status?: string
          student_record_id?: string | null
          updated_at?: string
        }
        Update: {
          child_age?: number | null
          child_name?: string
          contact_email?: string
          created_at?: string
          family_id?: string
          id?: string
          listing_id?: string
          message?: string | null
          provider_id?: string
          provider_note?: string | null
          status?: string
          student_record_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_requests_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_requests_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_requests_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_requests_student_record_id_fkey"
            columns: ["student_record_id"]
            isOneToOne: false
            referencedRelation: "student_records"
            referencedColumns: ["id"]
          },
        ]
      }
      center_agreements: {
        Row: {
          activated_at: string | null
          agreement_text: string
          center_id: string
          commission_percent: number
          draft_only: boolean
          issued_at: string
          issued_by: string
          qc_signed_at: string | null
          qc_signed_name: string
          signed_at: string | null
          signed_by: string | null
          signed_name: string | null
          version: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          agreement_text: string
          center_id: string
          commission_percent?: number
          draft_only?: boolean
          issued_at?: string
          issued_by: string
          qc_signed_at?: string | null
          qc_signed_name?: string
          signed_at?: string | null
          signed_by?: string | null
          signed_name?: string | null
          version: string
        }
        Update: {
          activated_at?: string | null
          agreement_text?: string
          center_id?: string
          commission_percent?: number
          draft_only?: boolean
          issued_at?: string
          issued_by?: string
          qc_signed_at?: string | null
          qc_signed_name?: string
          signed_at?: string | null
          signed_by?: string | null
          signed_name?: string | null
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "center_agreements_center_id_fkey"
            columns: ["center_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "center_agreements_issued_by_fkey"
            columns: ["issued_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "center_agreements_signed_by_fkey"
            columns: ["signed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      center_billing_terms: {
        Row: {
          center_id: string
          commission_percent: number
          note: string
          updated_at: string
          updated_by: string
        }
        ComputedFields: never
        Insert: {
          center_id: string
          commission_percent?: number
          note?: string
          updated_at?: string
          updated_by: string
        }
        Update: {
          center_id?: string
          commission_percent?: number
          note?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "center_billing_terms_center_id_fkey"
            columns: ["center_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "center_billing_terms_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      center_branches: {
        Row: {
          address: string
          center_id: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          address: string
          center_id: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          address?: string
          center_id?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "center_branches_center_id_fkey"
            columns: ["center_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      center_documents: {
        Row: {
          center_id: string
          created_at: string
          id: string
          kind: string
          path: string
          review_note: string
          review_status: string
        }
        ComputedFields: never
        Insert: {
          center_id: string
          created_at?: string
          id?: string
          kind: string
          path: string
          review_note?: string
          review_status?: string
        }
        Update: {
          center_id?: string
          created_at?: string
          id?: string
          kind?: string
          path?: string
          review_note?: string
          review_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "center_documents_center_id_fkey"
            columns: ["center_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      center_invoice_lines: {
        Row: {
          commission_cents: number
          enrollment_id: string
          id: string
          invoice_id: string
          listing_id: string
          price_source: string
          student_record_id: string
          tuition_cents: number
        }
        ComputedFields: never
        Insert: {
          commission_cents: number
          enrollment_id: string
          id?: string
          invoice_id: string
          listing_id: string
          price_source: string
          student_record_id: string
          tuition_cents: number
        }
        Update: {
          commission_cents?: number
          enrollment_id?: string
          id?: string
          invoice_id?: string
          listing_id?: string
          price_source?: string
          student_record_id?: string
          tuition_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "center_invoice_lines_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "center_invoice_lines_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "center_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "center_invoice_lines_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "center_invoice_lines_student_record_id_fkey"
            columns: ["student_record_id"]
            isOneToOne: false
            referencedRelation: "student_records"
            referencedColumns: ["id"]
          },
        ]
      }
      center_invoices: {
        Row: {
          basis: string
          center_id: string
          commission_percent: number
          created_at: string
          created_by: string
          id: string
          issued_at: string | null
          note: string
          paid_at: string | null
          period_end: string
          period_start: string
          status: string
        }
        ComputedFields: never
        Insert: {
          basis?: string
          center_id: string
          commission_percent: number
          created_at?: string
          created_by: string
          id?: string
          issued_at?: string | null
          note?: string
          paid_at?: string | null
          period_end: string
          period_start: string
          status?: string
        }
        Update: {
          basis?: string
          center_id?: string
          commission_percent?: number
          created_at?: string
          created_by?: string
          id?: string
          issued_at?: string | null
          note?: string
          paid_at?: string | null
          period_end?: string
          period_start?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "center_invoices_center_id_fkey"
            columns: ["center_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "center_invoices_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      center_rooms: {
        Row: {
          branch_id: string
          capacity: number
          center_id: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          capacity: number
          center_id: string
          id?: string
          name: string
        }
        Update: {
          branch_id?: string
          capacity?: number
          center_id?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "center_rooms_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "center_branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "center_rooms_center_id_fkey"
            columns: ["center_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      center_teachers: {
        Row: {
          center_id: string
          created_at: string
          id: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          center_id: string
          created_at?: string
          id?: string
          teacher_id: string
        }
        Update: {
          center_id?: string
          created_at?: string
          id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "center_teachers_center_id_fkey"
            columns: ["center_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "center_teachers_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      child_consents: {
        Row: {
          granted: boolean
          id: string
          parent_id: string
          purpose: string
          recorded_at: string
          student_record_id: string
          withdrawn_at: string | null
          wording_version: string
        }
        ComputedFields: never
        Insert: {
          granted?: boolean
          id?: string
          parent_id: string
          purpose: string
          recorded_at?: string
          student_record_id: string
          withdrawn_at?: string | null
          wording_version?: string
        }
        Update: {
          granted?: boolean
          id?: string
          parent_id?: string
          purpose?: string
          recorded_at?: string
          student_record_id?: string
          withdrawn_at?: string | null
          wording_version?: string
        }
        Relationships: [
          {
            foreignKeyName: "child_consents_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "child_consents_student_record_id_fkey"
            columns: ["student_record_id"]
            isOneToOne: false
            referencedRelation: "student_records"
            referencedColumns: ["id"]
          },
        ]
      }
      child_data_access_log: {
        Row: {
          action: string
          actor_id: string
          created_at: string
          id: string
          student_record_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          created_at?: string
          id?: string
          student_record_id: string
        }
        Update: {
          action?: string
          actor_id?: string
          created_at?: string
          id?: string
          student_record_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "child_data_access_log_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "child_data_access_log_student_record_id_fkey"
            columns: ["student_record_id"]
            isOneToOne: false
            referencedRelation: "student_records"
            referencedColumns: ["id"]
          },
        ]
      }
      child_data_requests: {
        Row: {
          admin_note: string
          id: string
          kind: string
          note: string
          parent_id: string
          requested_at: string
          resolved_at: string | null
          status: string
          student_record_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string
          id?: string
          kind: string
          note?: string
          parent_id: string
          requested_at?: string
          resolved_at?: string | null
          status?: string
          student_record_id: string
        }
        Update: {
          admin_note?: string
          id?: string
          kind?: string
          note?: string
          parent_id?: string
          requested_at?: string
          resolved_at?: string | null
          status?: string
          student_record_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "child_data_requests_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "child_data_requests_student_record_id_fkey"
            columns: ["student_record_id"]
            isOneToOne: false
            referencedRelation: "student_records"
            referencedColumns: ["id"]
          },
        ]
      }
      class_meetings: {
        Row: {
          join_url: string
          listing_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          join_url?: string
          listing_id: string
          updated_at?: string
        }
        Update: {
          join_url?: string
          listing_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_meetings_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: true
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      class_notices: {
        Row: {
          created_at: string
          id: string
          listing_id: string
          message: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          listing_id: string
          message: string
          sender_id: string
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string
          message?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_notices_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_notices_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      class_sessions: {
        Row: {
          completed_at: string | null
          id: string
          lesson_id: string | null
          listing_id: string
          minutes: number
          session_date: string
          summary: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          id?: string
          lesson_id?: string | null
          listing_id: string
          minutes?: number
          session_date: string
          summary?: string
          teacher_id: string
        }
        Update: {
          completed_at?: string | null
          id?: string
          lesson_id?: string | null
          listing_id?: string
          minutes?: number
          session_date?: string
          summary?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_sessions_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "learning_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_sessions_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_sessions_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      compass_results: {
        Row: {
          answers: NonNullable<Json>
          band: string
          created_at: string
          entitlement: string
          id: string
          info: NonNullable<Json>
          is_paid_retake: boolean
          overall: number
          overall_score: number | null
          payment_id: string | null
          percentile: number | null
          respondent: string
          scores: NonNullable<Json>
          student_record_id: string
          taken_by: string | null
        }
        ComputedFields: never
        Insert: {
          answers: NonNullable<Json>
          band: string
          created_at?: string
          entitlement: string
          id?: string
          info?: NonNullable<Json>
          is_paid_retake?: boolean
          overall: number
          overall_score?: number | null
          payment_id?: string | null
          percentile?: number | null
          respondent?: string
          scores: NonNullable<Json>
          student_record_id: string
          taken_by?: string | null
        }
        Update: {
          answers?: NonNullable<Json>
          band?: string
          created_at?: string
          entitlement?: string
          id?: string
          info?: NonNullable<Json>
          is_paid_retake?: boolean
          overall?: number
          overall_score?: number | null
          payment_id?: string | null
          percentile?: number | null
          respondent?: string
          scores?: NonNullable<Json>
          student_record_id?: string
          taken_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "compass_results_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compass_results_student_record_id_fkey"
            columns: ["student_record_id"]
            isOneToOne: false
            referencedRelation: "student_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compass_results_taken_by_fkey"
            columns: ["taken_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      course_author_drafts: {
        Row: {
          created_by: string
          id: string
          level_number: number | null
          outline: string
          published_at: string | null
          review_note: string
          review_status: string
          reviewer_id: string | null
          revision: number
          slug: string | null
          status: string
          summary: string
          target_course_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_by: string
          id?: string
          level_number?: number | null
          outline?: string
          published_at?: string | null
          review_note?: string
          review_status?: string
          reviewer_id?: string | null
          revision?: number
          slug?: string | null
          status?: string
          summary?: string
          target_course_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_by?: string
          id?: string
          level_number?: number | null
          outline?: string
          published_at?: string | null
          review_note?: string
          review_status?: string
          reviewer_id?: string | null
          revision?: number
          slug?: string | null
          status?: string
          summary?: string
          target_course_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_author_drafts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_author_drafts_level_number_fkey"
            columns: ["level_number"]
            isOneToOne: false
            referencedRelation: "levels"
            referencedColumns: ["number"]
          },
          {
            foreignKeyName: "course_author_drafts_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_author_drafts_target_course_id_fkey"
            columns: ["target_course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_author_versions: {
        Row: {
          actor_id: string
          draft_id: string
          id: string
          outline: string
          revision: number
          saved_at: string
          summary: string
          title: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          draft_id: string
          id?: string
          outline: string
          revision: number
          saved_at?: string
          summary: string
          title: string
        }
        Update: {
          actor_id?: string
          draft_id?: string
          id?: string
          outline?: string
          revision?: number
          saved_at?: string
          summary?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_author_versions_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_author_versions_draft_id_fkey"
            columns: ["draft_id"]
            isOneToOne: false
            referencedRelation: "course_author_drafts"
            referencedColumns: ["id"]
          },
        ]
      }
      course_completions: {
        Row: {
          completed_at: string
          course_id: string
          id: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          course_id: string
          id?: string
          student_id: string
        }
        Update: {
          completed_at?: string
          course_id?: string
          id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_completions_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_completions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      course_content_imports: {
        Row: {
          imported_at: string | null
          request_id: number | null
          slug: string
          source_sha256: string
          source_url: string
        }
        ComputedFields: never
        Insert: {
          imported_at?: string | null
          request_id?: number | null
          slug: string
          source_sha256: string
          source_url: string
        }
        Update: {
          imported_at?: string | null
          request_id?: number | null
          slug?: string
          source_sha256?: string
          source_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_content_imports_slug_fkey"
            columns: ["slug"]
            isOneToOne: true
            referencedRelation: "courses"
            referencedColumns: ["slug"]
          },
        ]
      }
      course_price_changes: {
        Row: {
          created_at: string
          created_by: string
          id: string
          level_number: number
          modality: string
          monthly_cents: number
          status: string
          stripe_price_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          level_number: number
          modality: string
          monthly_cents: number
          status?: string
          stripe_price_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          level_number?: number
          modality?: string
          monthly_cents?: number
          status?: string
          stripe_price_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_price_changes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          artifact_name: string
          artifact_summary: string
          id: string
          lead_competencies: string[]
          level_band: string | null
          level_color: string
          level_number: number
          position: number
          slug: string
          summary: string
          title: string
          week_count: number
        }
        ComputedFields: never
        Insert: {
          artifact_name?: string
          artifact_summary?: string
          id?: string
          lead_competencies?: string[]
          level_band?: string | null
          level_color: string
          level_number: number
          position: number
          slug: string
          summary?: string
          title: string
          week_count?: number
        }
        Update: {
          artifact_name?: string
          artifact_summary?: string
          id?: string
          lead_competencies?: string[]
          level_band?: string | null
          level_color?: string
          level_number?: number
          position?: number
          slug?: string
          summary?: string
          title?: string
          week_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "courses_level_number_fkey"
            columns: ["level_number"]
            isOneToOne: false
            referencedRelation: "levels"
            referencedColumns: ["number"]
          },
        ]
      }
      delivery_links: {
        Row: {
          created_at: string
          delivery_system: string
          external_ref: string
          id: string
          label: string
          launch_mode: string
          lesson_id: string
          role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delivery_system?: string
          external_ref: string
          id?: string
          label: string
          launch_mode?: string
          lesson_id: string
          role: string
        }
        Update: {
          created_at?: string
          delivery_system?: string
          external_ref?: string
          id?: string
          label?: string
          launch_mode?: string
          lesson_id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_links_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "learning_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollments: {
        Row: {
          created_at: string
          id: string
          listing_id: string
          student_record_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          listing_id: string
          student_record_id: string
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string
          student_record_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_student_record_id_fkey"
            columns: ["student_record_id"]
            isOneToOne: false
            referencedRelation: "student_records"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_lessons: {
        Row: {
          big_question: string
          build_bit: string
          concept: string
          course_id: string
          full_content: Json | null
          id: string
          lesson_type: string
          material_version: number
          outcomes: string[]
          stretch_material: string
          supported_material: string
          teacher_guide_url: string | null
          title: string
          week_number: number
          worksheet_label: string
        }
        ComputedFields: never
        Insert: {
          big_question: string
          build_bit?: string
          concept: string
          course_id: string
          full_content?: Json | null
          id?: string
          lesson_type?: string
          material_version?: number
          outcomes?: string[]
          stretch_material?: string
          supported_material?: string
          teacher_guide_url?: string | null
          title: string
          week_number: number
          worksheet_label: string
        }
        Update: {
          big_question?: string
          build_bit?: string
          concept?: string
          course_id?: string
          full_content?: Json | null
          id?: string
          lesson_type?: string
          material_version?: number
          outcomes?: string[]
          stretch_material?: string
          supported_material?: string
          teacher_guide_url?: string | null
          title?: string
          week_number?: number
          worksheet_label?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_notifications: {
        Row: {
          created_at: string
          destination: string
          event_key: string
          id: string
          message: string
          read_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          destination?: string
          event_key: string
          id?: string
          message: string
          read_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          destination?: string
          event_key?: string
          id?: string
          message?: string
          read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_support: {
        Row: {
          id: string
          listing_id: string
          mode: string
          student_record_id: string
          updated_by: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          listing_id: string
          mode?: string
          student_record_id: string
          updated_by: string
        }
        Update: {
          id?: string
          listing_id?: string
          mode?: string
          student_record_id?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_support_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_support_student_record_id_fkey"
            columns: ["student_record_id"]
            isOneToOne: false
            referencedRelation: "student_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_support_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      levels: {
        Row: {
          color: string
          name: string
          number: number
        }
        ComputedFields: never
        Insert: {
          color: string
          name: string
          number: number
        }
        Update: {
          color?: string
          name?: string
          number?: number
        }
        Relationships: []
      }
      listings: {
        Row: {
          age_max: number | null
          age_min: number | null
          assigned_teacher_id: string | null
          billing_months: number | null
          branch_id: string | null
          capacity: number | null
          category: string
          course_id: string | null
          created_at: string
          description: string
          end_date: string | null
          format: string
          id: string
          location: string | null
          price_cents: number | null
          price_unit: string
          provider_id: string
          room_id: string | null
          schedule: string | null
          start_date: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          age_max?: number | null
          age_min?: number | null
          assigned_teacher_id?: string | null
          billing_months?: number | null
          branch_id?: string | null
          capacity?: number | null
          category?: string
          course_id?: string | null
          created_at?: string
          description?: string
          end_date?: string | null
          format?: string
          id?: string
          location?: string | null
          price_cents?: number | null
          price_unit?: string
          provider_id: string
          room_id?: string | null
          schedule?: string | null
          start_date?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          age_max?: number | null
          age_min?: number | null
          assigned_teacher_id?: string | null
          billing_months?: number | null
          branch_id?: string | null
          capacity?: number | null
          category?: string
          course_id?: string | null
          created_at?: string
          description?: string
          end_date?: string | null
          format?: string
          id?: string
          location?: string | null
          price_cents?: number | null
          price_unit?: string
          provider_id?: string
          room_id?: string | null
          schedule?: string | null
          start_date?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "listings_assigned_teacher_id_fkey"
            columns: ["assigned_teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listings_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "center_branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listings_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listings_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listings_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "center_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      moodle_activity_results: {
        Row: {
          completed_at: string | null
          external_attempt_id: string
          external_ref: string
          grade: number | null
          id: string
          lesson_id: string
          max_grade: number | null
          received_at: string
          response: NonNullable<Json>
          student_record_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          external_attempt_id: string
          external_ref: string
          grade?: number | null
          id?: string
          lesson_id: string
          max_grade?: number | null
          received_at?: string
          response?: NonNullable<Json>
          student_record_id: string
        }
        Update: {
          completed_at?: string | null
          external_attempt_id?: string
          external_ref?: string
          grade?: number | null
          id?: string
          lesson_id?: string
          max_grade?: number | null
          received_at?: string
          response?: NonNullable<Json>
          student_record_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "moodle_activity_results_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "learning_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moodle_activity_results_student_record_id_fkey"
            columns: ["student_record_id"]
            isOneToOne: false
            referencedRelation: "student_records"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          message: string
          phase: string
          read_at: string | null
          result_id: string
          student_record_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          phase: string
          read_at?: string | null
          result_id: string
          student_record_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          phase?: string
          read_at?: string | null
          result_id?: string
          student_record_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_result_id_fkey"
            columns: ["result_id"]
            isOneToOne: false
            referencedRelation: "compass_results"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_student_record_id_fkey"
            columns: ["student_record_id"]
            isOneToOne: false
            referencedRelation: "student_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      operational_audit: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: string
          target_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: string
          target_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: string
          target_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "operational_audit_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      parent_agreements: {
        Row: {
          agreement_text: string
          consents: NonNullable<Json>
          draft_only: boolean
          id: string
          parent_id: string
          signed_at: string
          signed_name: string
          student_record_id: string
          version: string
        }
        ComputedFields: never
        Insert: {
          agreement_text: string
          consents: NonNullable<Json>
          draft_only?: boolean
          id?: string
          parent_id: string
          signed_at?: string
          signed_name: string
          student_record_id: string
          version: string
        }
        Update: {
          agreement_text?: string
          consents?: NonNullable<Json>
          draft_only?: boolean
          id?: string
          parent_id?: string
          signed_at?: string
          signed_name?: string
          student_record_id?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "parent_agreements_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parent_agreements_student_record_id_fkey"
            columns: ["student_record_id"]
            isOneToOne: false
            referencedRelation: "student_records"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          auto_progression: boolean
          booking_request_id: string | null
          course_end_at: string | null
          created_at: string
          environment: string
          id: string
          kind: string
          locked_monthly_cents: number | null
          locked_stripe_price_id: string | null
          months: number | null
          previous_payment_id: string | null
          price_id: string
          progression_note: string | null
          respondent: string | null
          status: string
          stripe_customer_id: string | null
          stripe_session_id: string
          stripe_subscription_id: string | null
          student_record_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auto_progression?: boolean
          booking_request_id?: string | null
          course_end_at?: string | null
          created_at?: string
          environment: string
          id?: string
          kind: string
          locked_monthly_cents?: number | null
          locked_stripe_price_id?: string | null
          months?: number | null
          previous_payment_id?: string | null
          price_id: string
          progression_note?: string | null
          respondent?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_session_id: string
          stripe_subscription_id?: string | null
          student_record_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          auto_progression?: boolean
          booking_request_id?: string | null
          course_end_at?: string | null
          created_at?: string
          environment?: string
          id?: string
          kind?: string
          locked_monthly_cents?: number | null
          locked_stripe_price_id?: string | null
          months?: number | null
          previous_payment_id?: string | null
          price_id?: string
          progression_note?: string | null
          respondent?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_session_id?: string
          stripe_subscription_id?: string | null
          student_record_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_booking_request_id_fkey"
            columns: ["booking_request_id"]
            isOneToOne: false
            referencedRelation: "booking_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_previous_payment_id_fkey"
            columns: ["previous_payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_student_record_id_fkey"
            columns: ["student_record_id"]
            isOneToOne: false
            referencedRelation: "student_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_type: string
          bio: string | null
          city: string | null
          created_at: string
          display_name: string
          id: string
          preview_role: string
        }
        ComputedFields: never
        Insert: {
          account_type?: string
          bio?: string | null
          city?: string | null
          created_at?: string
          display_name?: string
          id: string
          preview_role?: string
        }
        Update: {
          account_type?: string
          bio?: string | null
          city?: string | null
          created_at?: string
          display_name?: string
          id?: string
          preview_role?: string
        }
        Relationships: []
      }
      program_pricing: {
        Row: {
          level_number: number
          modality: string
          monthly_cents: number
          months: number
          sandbox_monthly_cents: number | null
          sandbox_stripe_price_id: string | null
        }
        ComputedFields: never
        Insert: {
          level_number: number
          modality: string
          monthly_cents: number
          months: number
          sandbox_monthly_cents?: number | null
          sandbox_stripe_price_id?: string | null
        }
        Update: {
          level_number?: number
          modality?: string
          monthly_cents?: number
          months?: number
          sandbox_monthly_cents?: number | null
          sandbox_stripe_price_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "program_pricing_level_number_fkey"
            columns: ["level_number"]
            isOneToOne: false
            referencedRelation: "levels"
            referencedColumns: ["number"]
          },
        ]
      }
      session_attendance: {
        Row: {
          catch_up_done: boolean
          catch_up_note: string
          id: string
          session_id: string
          status: string
          student_record_id: string
        }
        ComputedFields: never
        Insert: {
          catch_up_done?: boolean
          catch_up_note?: string
          id?: string
          session_id: string
          status: string
          student_record_id: string
        }
        Update: {
          catch_up_done?: boolean
          catch_up_note?: string
          id?: string
          session_id?: string
          status?: string
          student_record_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_attendance_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "class_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_attendance_student_record_id_fkey"
            columns: ["student_record_id"]
            isOneToOne: false
            referencedRelation: "student_records"
            referencedColumns: ["id"]
          },
        ]
      }
      student_course_completions: {
        Row: {
          completed_at: string
          course_id: string
          id: string
          recorded_by: string | null
          student_record_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          course_id: string
          id?: string
          recorded_by?: string | null
          student_record_id: string
        }
        Update: {
          completed_at?: string
          course_id?: string
          id?: string
          recorded_by?: string | null
          student_record_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_course_completions_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_course_completions_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_course_completions_student_record_id_fkey"
            columns: ["student_record_id"]
            isOneToOne: false
            referencedRelation: "student_records"
            referencedColumns: ["id"]
          },
        ]
      }
      student_journals: {
        Row: {
          claim_vs_proof: string
          confidence: string
          id: string
          journal_date: string
          next_check: string
          student_record_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          claim_vs_proof?: string
          confidence?: string
          id?: string
          journal_date?: string
          next_check?: string
          student_record_id: string
          updated_at?: string
        }
        Update: {
          claim_vs_proof?: string
          confidence?: string
          id?: string
          journal_date?: string
          next_check?: string
          student_record_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_journals_student_record_id_fkey"
            columns: ["student_record_id"]
            isOneToOne: false
            referencedRelation: "student_records"
            referencedColumns: ["id"]
          },
        ]
      }
      student_records: {
        Row: {
          age: number | null
          created_at: string
          id: string
          name: string
          parent_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          created_at?: string
          id?: string
          name: string
          parent_id?: string | null
          user_id?: string | null
        }
        Update: {
          age?: number | null
          created_at?: string
          id?: string
          name?: string
          parent_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_records_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_worksheets: {
        Row: {
          checkable_proof: string
          claim_example: string
          id: string
          lesson_id: string
          photo_path: string | null
          proof_example: string
          student_record_id: string
          submitted: boolean
          teacher_question: string
          truth_claim: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          checkable_proof?: string
          claim_example?: string
          id?: string
          lesson_id: string
          photo_path?: string | null
          proof_example?: string
          student_record_id: string
          submitted?: boolean
          teacher_question?: string
          truth_claim?: string
          updated_at?: string
        }
        Update: {
          checkable_proof?: string
          claim_example?: string
          id?: string
          lesson_id?: string
          photo_path?: string | null
          proof_example?: string
          student_record_id?: string
          submitted?: boolean
          teacher_question?: string
          truth_claim?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_worksheets_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "learning_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_worksheets_student_record_id_fkey"
            columns: ["student_record_id"]
            isOneToOne: false
            referencedRelation: "student_records"
            referencedColumns: ["id"]
          },
        ]
      }
      support_messages: {
        Row: {
          created_at: string
          id: string
          message: string
          sender_id: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          sender_id: string
          thread_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          sender_id?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "support_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      support_threads: {
        Row: {
          created_at: string
          id: string
          status: string
          subject: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          status?: string
          subject: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          status?: string
          subject?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_threads_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_admissions: {
        Row: {
          approval: string
          background_check: string
          center_id: string
          id: string
          note: string
          screening: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          approval?: string
          background_check?: string
          center_id: string
          id?: string
          note?: string
          screening?: string
          teacher_id: string
        }
        Update: {
          approval?: string
          background_check?: string
          center_id?: string
          id?: string
          note?: string
          screening?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_admissions_center_id_fkey"
            columns: ["center_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_admissions_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_clearances: {
        Row: {
          approval: string
          background_check: string
          note: string
          reviewed_at: string | null
          reviewed_by: string | null
          screening: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approval?: string
          background_check?: string
          note?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          screening?: string
          user_id: string
        }
        Update: {
          approval?: string
          background_check?: string
          note?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          screening?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_clearances_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_clearances_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_course_endorsements: {
        Row: {
          approved_at: string
          approved_by: string
          course_id: string
          enabled: boolean
          expires_at: string | null
          id: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string
          approved_by: string
          course_id: string
          enabled?: boolean
          expires_at?: string | null
          id?: string
          teacher_id: string
        }
        Update: {
          approved_at?: string
          approved_by?: string
          course_id?: string
          enabled?: boolean
          expires_at?: string | null
          id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_course_endorsements_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_course_endorsements_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_course_endorsements_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_onboarding: {
        Row: {
          availability: string
          certification_requested_at: string | null
          date_of_birth: string | null
          emergency_contact: string
          experience: string
          id_document: string | null
          languages: string
          payment_details: string
          phone: string
          qualification: string
          qualification_document: string | null
          review_note: string
          review_status: string
          reviewed_at: string | null
          submitted_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          availability?: string
          certification_requested_at?: string | null
          date_of_birth?: string | null
          emergency_contact?: string
          experience?: string
          id_document?: string | null
          languages?: string
          payment_details?: string
          phone?: string
          qualification?: string
          qualification_document?: string | null
          review_note?: string
          review_status?: string
          reviewed_at?: string | null
          submitted_at?: string | null
          user_id: string
        }
        Update: {
          availability?: string
          certification_requested_at?: string | null
          date_of_birth?: string | null
          emergency_contact?: string
          experience?: string
          id_document?: string | null
          languages?: string
          payment_details?: string
          phone?: string
          qualification?: string
          qualification_document?: string | null
          review_note?: string
          review_status?: string
          reviewed_at?: string | null
          submitted_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_onboarding_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_training_modules: {
        Row: {
          answer_key: number[]
          id: string
          position: number
          stage: number
          title: string
        }
        ComputedFields: never
        Insert: {
          answer_key: number[]
          id: string
          position: number
          stage: number
          title: string
        }
        Update: {
          answer_key?: number[]
          id?: string
          position?: number
          stage?: number
          title?: string
        }
        Relationships: []
      }
      teacher_training_progress: {
        Row: {
          answers: number[] | null
          attempts: number
          module_id: string
          passed_at: string | null
          read_at: string | null
          reflection: string
          score: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers?: number[] | null
          attempts?: number
          module_id: string
          passed_at?: string | null
          read_at?: string | null
          reflection?: string
          score?: number
          user_id: string
        }
        Update: {
          answers?: number[] | null
          attempts?: number
          module_id?: string
          passed_at?: string | null
          read_at?: string | null
          reflection?: string
          score?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_training_progress_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "teacher_training_modules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_training_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      validated_learning_evidence: {
        Row: {
          attempt_id: string
          feedback: string
          id: string
          lesson_id: string
          reviewed_by: string
          rubric: NonNullable<Json>
          student_record_id: string
          teacher_reply: string
          validated_at: string
        }
        ComputedFields: never
        Insert: {
          attempt_id: string
          feedback: string
          id?: string
          lesson_id: string
          reviewed_by: string
          rubric: NonNullable<Json>
          student_record_id: string
          teacher_reply: string
          validated_at?: string
        }
        Update: {
          attempt_id?: string
          feedback?: string
          id?: string
          lesson_id?: string
          reviewed_by?: string
          rubric?: NonNullable<Json>
          student_record_id?: string
          teacher_reply?: string
          validated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "validated_learning_evidence_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: true
            referencedRelation: "worksheet_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "validated_learning_evidence_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "learning_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "validated_learning_evidence_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "validated_learning_evidence_student_record_id_fkey"
            columns: ["student_record_id"]
            isOneToOne: false
            referencedRelation: "student_records"
            referencedColumns: ["id"]
          },
        ]
      }
      worksheet_attempts: {
        Row: {
          attempt_number: number
          id: string
          lesson_id: string
          material_version: number
          response: NonNullable<Json>
          student_record_id: string
          submitted_at: string
          worksheet_id: string
          worksheet_updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempt_number: number
          id?: string
          lesson_id: string
          material_version: number
          response: NonNullable<Json>
          student_record_id: string
          submitted_at?: string
          worksheet_id: string
          worksheet_updated_at: string
        }
        Update: {
          attempt_number?: number
          id?: string
          lesson_id?: string
          material_version?: number
          response?: NonNullable<Json>
          student_record_id?: string
          submitted_at?: string
          worksheet_id?: string
          worksheet_updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "worksheet_attempts_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "learning_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worksheet_attempts_student_record_id_fkey"
            columns: ["student_record_id"]
            isOneToOne: false
            referencedRelation: "student_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worksheet_attempts_worksheet_id_fkey"
            columns: ["worksheet_id"]
            isOneToOne: false
            referencedRelation: "student_worksheets"
            referencedColumns: ["id"]
          },
        ]
      }
      worksheet_reviews: {
        Row: {
          checkable_claim: string
          claim_proof: string
          evidence: string
          feedback: string
          lesson_id: string
          reviewed_at: string
          reviewed_by: string
          student_record_id: string
          teacher_reply: string
          worksheet_id: string
          worksheet_updated_at: string
        }
        ComputedFields: never
        Insert: {
          checkable_claim: string
          claim_proof: string
          evidence: string
          feedback?: string
          lesson_id: string
          reviewed_at?: string
          reviewed_by: string
          student_record_id: string
          teacher_reply?: string
          worksheet_id: string
          worksheet_updated_at: string
        }
        Update: {
          checkable_claim?: string
          claim_proof?: string
          evidence?: string
          feedback?: string
          lesson_id?: string
          reviewed_at?: string
          reviewed_by?: string
          student_record_id?: string
          teacher_reply?: string
          worksheet_id?: string
          worksheet_updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "worksheet_reviews_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "learning_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worksheet_reviews_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worksheet_reviews_student_record_id_fkey"
            columns: ["student_record_id"]
            isOneToOne: false
            referencedRelation: "student_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worksheet_reviews_worksheet_id_fkey"
            columns: ["worksheet_id"]
            isOneToOne: true
            referencedRelation: "student_worksheets"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      active_course_enrollment: {
        Args: { _listing?: string; _student: string }
        Returns: boolean
      }
      add_center_teacher: { Args: { _email: string }; Returns: undefined }
      admin_begin_test_price_change: {
        Args: {
          _level_number: number
          _modality: string
          _monthly_cents: number
        }
        Returns: {
          created_at: string
          created_by: string
          id: string
          level_number: number
          modality: string
          monthly_cents: number
          status: string
          stripe_price_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "course_price_changes"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_set_program_price: {
        Args: {
          _level_number: number
          _modality: string
          _monthly_cents: number
        }
        Returns: undefined
      }
      admin_set_role: {
        Args: {
          _enabled: boolean
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: undefined
      }
      can_read_learning_detail: {
        Args: { _lesson: string; _student: string }
        Returns: boolean
      }
      can_read_student: { Args: { _id: string }; Returns: boolean }
      center_is_active: { Args: { _center: string }; Returns: boolean }
      compass_access: {
        Args: { _respondent?: string; _student_id: string }
        Returns: Json
      }
      compass_access_list: { Args: Record<PropertyKey, never>; Returns: Json }
      compass_band: { Args: { _s: number }; Returns: string }
      compass_compute: { Args: { _answers: Json }; Returns: Json }
      compass_next_date: { Args: { _last: string }; Returns: string }
      compass_refresh_notifications: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      compass_report_norms: { Args: { _result_ids: string[] }; Returns: Json }
      draft_center_invoice: {
        Args: { _center: string; _end: string; _start: string }
        Returns: string
      }
      eligible_center_teachers: {
        Args: Record<PropertyKey, never>
        Returns: {
          center_id: string
          display_name: string
          teacher_id: string
        }[]
      }
      finish_test_price_change: {
        Args: { _change_id: string; _price_id: string }
        Returns: undefined
      }
      has_child_consent: {
        Args: { _purpose: string; _student: string }
        Returns: boolean
      }
      has_parent_agreement: { Args: { _student: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      mark_student_complete: {
        Args: { _course_id: string; _student_id: string }
        Returns: undefined
      }
      prepare_next_test_course: {
        Args: { _payment_id: string }
        Returns: {
          auto_progression: boolean
          booking_request_id: string | null
          course_end_at: string | null
          created_at: string
          environment: string
          id: string
          kind: string
          locked_monthly_cents: number | null
          locked_stripe_price_id: string | null
          months: number | null
          previous_payment_id: string | null
          price_id: string
          progression_note: string | null
          respondent: string | null
          status: string
          stripe_customer_id: string | null
          stripe_session_id: string
          stripe_subscription_id: string | null
          student_record_id: string | null
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "payments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      publish_course_draft: {
        Args: { _draft: string; _revision: number }
        Returns: string
      }
      read_learning_file: { Args: { _path: string }; Returns: boolean }
      record_child_access: {
        Args: { _action?: string; _student: string }
        Returns: undefined
      }
      remove_center_teacher: { Args: { _id: string }; Returns: undefined }
      request_teacher_certification: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      review_course_draft: {
        Args: { _decision: string; _draft: string; _note: string }
        Returns: undefined
      }
      review_is_current: {
        Args: { _stamp: string; _worksheet: string }
        Returns: boolean
      }
      sign_center_agreement: { Args: { _name: string }; Returns: undefined }
      sign_parent_agreement: {
        Args: {
          _consents: Json
          _name: string
          _student: string
          _text: string
          _version: string
        }
        Returns: string
      }
      start_my_journey: { Args: Record<PropertyKey, never>; Returns: string }
      stop_course_progression: {
        Args: { _payment_id: string }
        Returns: undefined
      }
      submit_compass: {
        Args: {
          _answers: Json
          _info?: Json
          _respondent?: string
          _student_id: string
        }
        Returns: string
      }
      teacher_ready_for_course: {
        Args: { _center?: string; _course: string; _teacher: string }
        Returns: boolean
      }
      teacher_training_action: {
        Args: { p_answers?: number[]; p_module: string; p_reflection?: string }
        Returns: {
          answers: number[] | null
          attempts: number
          module_id: string
          passed_at: string | null
          read_at: string | null
          reflection: string
          score: number
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "teacher_training_progress"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      teaches_class: { Args: { _listing: string }; Returns: boolean }
      withdraw_teacher_onboarding: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      write_learning_file: { Args: { _path: string }; Returns: boolean }
    }
    Enums: {
      app_role: "teacher" | "center" | "admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["teacher", "center", "admin"],
    },
  },
} as const
