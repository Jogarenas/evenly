export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      allocation_suggestions: {
        Row: {
          created_at: string;
          created_by: string;
          expires_at: string;
          group_id: string;
          id: string;
          snapshot: NonNullable<Json>;
          snapshot_hash: string;
          suggestions: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by: string;
          expires_at?: string;
          group_id: string;
          id?: string;
          snapshot: NonNullable<Json>;
          snapshot_hash: string;
          suggestions: NonNullable<Json>;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          expires_at?: string;
          group_id?: string;
          id?: string;
          snapshot?: NonNullable<Json>;
          snapshot_hash?: string;
          suggestions?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "allocation_suggestions_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "allocation_suggestions_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
        ];
      };
      assignment_drafts: {
        Row: {
          confirmed_assignment_id: string | null;
          created_at: string;
          created_by: string;
          generated_plan: NonNullable<Json>;
          group_id: string;
          id: string;
          prompt_version: string;
          schema_version: string;
          source: NonNullable<Json>;
          source_revision: string;
        };
        ComputedFields: never;
        Insert: {
          confirmed_assignment_id?: string | null;
          created_at?: string;
          created_by: string;
          generated_plan: NonNullable<Json>;
          group_id: string;
          id?: string;
          prompt_version: string;
          schema_version: string;
          source: NonNullable<Json>;
          source_revision: string;
        };
        Update: {
          confirmed_assignment_id?: string | null;
          created_at?: string;
          created_by?: string;
          generated_plan?: NonNullable<Json>;
          group_id?: string;
          id?: string;
          prompt_version?: string;
          schema_version?: string;
          source?: NonNullable<Json>;
          source_revision?: string;
        };
        Relationships: [
          {
            foreignKeyName: "assignment_drafts_confirmed_fk";
            columns: ["confirmed_assignment_id"];
            isOneToOne: false;
            referencedRelation: "assignments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "assignment_drafts_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "assignment_drafts_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
        ];
      };
      assignment_milestones: {
        Row: {
          assignment_id: string;
          complete: boolean;
          created_at: string;
          description: string;
          due_date: string;
          group_id: string;
          id: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          assignment_id: string;
          complete?: boolean;
          created_at?: string;
          description?: string;
          due_date: string;
          group_id: string;
          id?: string;
          title: string;
        };
        Update: {
          assignment_id?: string;
          complete?: boolean;
          created_at?: string;
          description?: string;
          due_date?: string;
          group_id?: string;
          id?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "assignment_milestones_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: false;
            referencedRelation: "assignments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "assignment_milestones_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
        ];
      };
      assignment_task_links: {
        Row: {
          assignment_id: string;
          milestone_id: string | null;
          task_id: string;
        };
        ComputedFields: never;
        Insert: {
          assignment_id: string;
          milestone_id?: string | null;
          task_id: string;
        };
        Update: {
          assignment_id?: string;
          milestone_id?: string | null;
          task_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "assignment_task_links_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: false;
            referencedRelation: "assignments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "assignment_task_links_milestone_id_fkey";
            columns: ["milestone_id"];
            isOneToOne: false;
            referencedRelation: "assignment_milestones";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "assignment_task_links_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: true;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
        ];
      };
      assignments: {
        Row: {
          created_at: string;
          created_by: string;
          draft_id: string;
          due_date: string;
          group_id: string;
          id: string;
          reviewed_plan: NonNullable<Json>;
          source_revision: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by: string;
          draft_id: string;
          due_date: string;
          group_id: string;
          id?: string;
          reviewed_plan: NonNullable<Json>;
          source_revision: string;
          title: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          draft_id?: string;
          due_date?: string;
          group_id?: string;
          id?: string;
          reviewed_plan?: NonNullable<Json>;
          source_revision?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "assignments_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "assignments_draft_id_fkey";
            columns: ["draft_id"];
            isOneToOne: true;
            referencedRelation: "assignment_drafts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "assignments_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
        ];
      };
      check_ins: {
        Row: {
          blocked: string | null;
          created_at: string;
          done: string | null;
          group_id: string;
          id: string;
          next: string | null;
          updated_at: string;
          user_id: string;
          week_start: string;
        };
        ComputedFields: never;
        Insert: {
          blocked?: string | null;
          created_at?: string;
          done?: string | null;
          group_id: string;
          id?: string;
          next?: string | null;
          updated_at?: string;
          user_id: string;
          week_start: string;
        };
        Update: {
          blocked?: string | null;
          created_at?: string;
          done?: string | null;
          group_id?: string;
          id?: string;
          next?: string | null;
          updated_at?: string;
          user_id?: string;
          week_start?: string;
        };
        Relationships: [
          {
            foreignKeyName: "check_ins_group_id_user_id_fkey";
            columns: ["group_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "group_members";
            referencedColumns: ["group_id", "user_id"];
          },
        ];
      };
      contribution_log: {
        Row: {
          corrects_entry_id: string | null;
          created_at: string;
          effort_size: Database["public"]["Enums"]["effort_size"] | null;
          event_type: Database["public"]["Enums"]["contribution_event"];
          group_id: string;
          id: string;
          task_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          corrects_entry_id?: string | null;
          created_at?: string;
          effort_size?: Database["public"]["Enums"]["effort_size"] | null;
          event_type: Database["public"]["Enums"]["contribution_event"];
          group_id: string;
          id?: string;
          task_id: string;
          user_id: string;
        };
        Update: {
          corrects_entry_id?: string | null;
          created_at?: string;
          effort_size?: Database["public"]["Enums"]["effort_size"] | null;
          event_type?: Database["public"]["Enums"]["contribution_event"];
          group_id?: string;
          id?: string;
          task_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "contribution_log_corrects_entry_id_fkey";
            columns: ["corrects_entry_id"];
            isOneToOne: false;
            referencedRelation: "contribution_log";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contribution_log_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contribution_log_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contribution_log_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      group_members: {
        Row: {
          group_id: string;
          joined_at: string;
          role: Database["public"]["Enums"]["member_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          group_id: string;
          joined_at?: string;
          role?: Database["public"]["Enums"]["member_role"];
          user_id: string;
        };
        Update: {
          group_id?: string;
          joined_at?: string;
          role?: Database["public"]["Enums"]["member_role"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      groups: {
        Row: {
          color: string | null;
          course: string | null;
          created_at: string;
          created_by: string;
          description: string | null;
          due_date: string | null;
          icon: string | null;
          id: string;
          name: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          color?: string | null;
          course?: string | null;
          created_at?: string;
          created_by?: string;
          description?: string | null;
          due_date?: string | null;
          icon?: string | null;
          id?: string;
          name: string;
          updated_at?: string;
        };
        Update: {
          color?: string | null;
          course?: string | null;
          created_at?: string;
          created_by?: string;
          description?: string | null;
          due_date?: string | null;
          icon?: string | null;
          id?: string;
          name?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "groups_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      invites: {
        Row: {
          created_at: string;
          created_by: string | null;
          expires_at: string;
          group_id: string;
          id: string;
          revoked: boolean;
          token: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          expires_at?: string;
          group_id: string;
          id?: string;
          revoked?: boolean;
          token?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          expires_at?: string;
          group_id?: string;
          id?: string;
          revoked?: boolean;
          token?: string;
        };
        Relationships: [
          {
            foreignKeyName: "invites_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invites_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
        ];
      };
      meeting_action_acceptances: {
        Row: {
          accepted_at: string;
          accepted_by: string;
          draft_id: string;
          group_id: string;
          item_id: string;
          reviewed_payload: NonNullable<Json>;
          task_id: string;
        };
        ComputedFields: never;
        Insert: {
          accepted_at?: string;
          accepted_by: string;
          draft_id: string;
          group_id: string;
          item_id: string;
          reviewed_payload: NonNullable<Json>;
          task_id: string;
        };
        Update: {
          accepted_at?: string;
          accepted_by?: string;
          draft_id?: string;
          group_id?: string;
          item_id?: string;
          reviewed_payload?: NonNullable<Json>;
          task_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "meeting_action_acceptances_accepted_by_fkey";
            columns: ["accepted_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "meeting_action_acceptances_draft_id_fkey";
            columns: ["draft_id"];
            isOneToOne: false;
            referencedRelation: "meeting_action_drafts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "meeting_action_acceptances_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "meeting_action_acceptances_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
        ];
      };
      meeting_action_drafts: {
        Row: {
          created_at: string;
          created_by: string;
          group_id: string;
          id: string;
          items: NonNullable<Json>;
          meeting_id: string;
          source_revision: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by: string;
          group_id: string;
          id: string;
          items: NonNullable<Json>;
          meeting_id: string;
          source_revision: number;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          group_id?: string;
          id?: string;
          items?: NonNullable<Json>;
          meeting_id?: string;
          source_revision?: number;
        };
        Relationships: [
          {
            foreignKeyName: "meeting_action_drafts_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "meeting_action_drafts_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "meeting_action_drafts_meeting_id_fkey";
            columns: ["meeting_id"];
            isOneToOne: false;
            referencedRelation: "meeting_notes";
            referencedColumns: ["id"];
          },
        ];
      };
      meeting_notes: {
        Row: {
          created_at: string;
          created_by: string;
          group_id: string;
          id: string;
          meeting_date: string;
          notes: string;
          revision: number;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by: string;
          group_id: string;
          id?: string;
          meeting_date: string;
          notes?: string;
          revision?: number;
          title: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          group_id?: string;
          id?: string;
          meeting_date?: string;
          notes?: string;
          revision?: number;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "meeting_notes_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "meeting_notes_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
        ];
      };
      member_skills: {
        Row: {
          availability_hours: number | null;
          group_id: string;
          skills: string[];
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          availability_hours?: number | null;
          group_id: string;
          skills?: string[];
          updated_at?: string;
          user_id: string;
        };
        Update: {
          availability_hours?: number | null;
          group_id?: string;
          skills?: string[];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "member_skills_group_id_user_id_fkey";
            columns: ["group_id", "user_id"];
            isOneToOne: true;
            referencedRelation: "group_members";
            referencedColumns: ["group_id", "user_id"];
          },
        ];
      };
      nudges_sent: {
        Row: {
          id: string;
          sent_at: string;
          task_id: string;
          type: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          sent_at?: string;
          task_id: string;
          type: string;
          user_id: string;
        };
        Update: {
          id?: string;
          sent_at?: string;
          task_id?: string;
          type?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "nudges_sent_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "nudges_sent_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string;
          id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          display_name?: string;
          id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          display_name?: string;
          id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      task_comments: {
        Row: {
          author_id: string;
          body: string;
          created_at: string;
          id: string;
          task_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string;
          body: string;
          created_at?: string;
          id?: string;
          task_id: string;
          updated_at?: string;
        };
        Update: {
          author_id?: string;
          body?: string;
          created_at?: string;
          id?: string;
          task_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "task_comments_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "task_comments_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
        ];
      };
      tasks: {
        Row: {
          completed_at: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          due_date: string | null;
          effort_hours: number | null;
          effort_size: Database["public"]["Enums"]["effort_size"] | null;
          group_id: string;
          id: string;
          owner_id: string | null;
          priority: Database["public"]["Enums"]["task_priority"];
          source: Database["public"]["Enums"]["task_source"];
          status: Database["public"]["Enums"]["task_status"];
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          completed_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          due_date?: string | null;
          effort_hours?: number | null;
          effort_size?: Database["public"]["Enums"]["effort_size"] | null;
          group_id: string;
          id?: string;
          owner_id?: string | null;
          priority?: Database["public"]["Enums"]["task_priority"];
          source?: Database["public"]["Enums"]["task_source"];
          status?: Database["public"]["Enums"]["task_status"];
          title: string;
          updated_at?: string;
        };
        Update: {
          completed_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          due_date?: string | null;
          effort_hours?: number | null;
          effort_size?: Database["public"]["Enums"]["effort_size"] | null;
          group_id?: string;
          id?: string;
          owner_id?: string | null;
          priority?: Database["public"]["Enums"]["task_priority"];
          source?: Database["public"]["Enums"]["task_source"];
          status?: Database["public"]["Enums"]["task_status"];
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tasks_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tasks_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tasks_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      ai_consume_quota: {
        Args: { p_group_id: string; p_kind: string; p_user_id: string };
        Returns: Json;
      };
      ai_read_cache: {
        Args: { p_group_id: string; p_key: string };
        Returns: Json;
      };
      ai_write_cache: {
        Args: {
          p_group_id: string;
          p_key: string;
          p_ttl: number;
          p_value: Json;
        };
        Returns: undefined;
      };
      allocation_apply: {
        Args: {
          p_acknowledge_warnings: boolean;
          p_action: string;
          p_group_id: string;
          p_owner_id: string;
          p_request_id: string;
          p_run_id: string;
          p_snapshot_hash: string;
          p_task_id: string;
        };
        Returns: Json;
      };
      allocation_get_state: { Args: { p_group_id: string }; Returns: Json };
      allocation_save_availability: {
        Args: {
          p_availability_hours: number;
          p_group_id: string;
          p_request_id: string;
          p_skills: string[];
        };
        Returns: Json;
      };
      allocation_save_suggestions: {
        Args: {
          p_group_id: string;
          p_request_id: string;
          p_snapshot_hash: string;
          p_suggestions: Json;
        };
        Returns: Json;
      };
      assignment_confirm: {
        Args: {
          p_draft_id: string;
          p_group_id: string;
          p_plan: Json;
          p_request_id: string;
          p_source_revision: string;
        };
        Returns: Json;
      };
      assignment_latest_draft: { Args: { p_group_id: string }; Returns: Json };
      assignment_list_milestones: {
        Args: { p_group_id: string };
        Returns: Json;
      };
      assignment_read_draft: {
        Args: { p_draft_id: string; p_group_id: string };
        Returns: Json;
      };
      assignment_store_draft: {
        Args: {
          p_group_id: string;
          p_plan: Json;
          p_prompt_version: string;
          p_schema_version: string;
          p_source: Json;
        };
        Returns: Json;
      };
      is_group_creator: { Args: { gid: string }; Returns: boolean };
      is_group_member: { Args: { gid: string }; Returns: boolean };
      meeting_confirm_actions: {
        Args: {
          p_draft_id: string;
          p_group_id: string;
          p_items: Json;
          p_request_id: string;
          p_source_revision: number;
        };
        Returns: Json;
      };
      meeting_get: {
        Args: { p_group_id: string; p_meeting_id: string };
        Returns: Json;
      };
      meeting_list: { Args: { p_group_id: string }; Returns: Json };
      meeting_save: {
        Args: {
          p_date: string;
          p_expected_revision: number;
          p_group_id: string;
          p_meeting_id: string;
          p_notes: string;
          p_request_id: string;
          p_title: string;
        };
        Returns: Json;
      };
      meeting_store_draft: {
        Args: {
          p_generation_id: string;
          p_group_id: string;
          p_items: Json;
          p_meeting_id: string;
          p_revision: number;
        };
        Returns: Json;
      };
      shares_group_with: { Args: { uid: string }; Returns: boolean };
    };
    Enums: {
      contribution_event: "completed" | "reopened";
      effort_size: "S" | "M" | "L";
      member_role: "creator" | "member";
      task_priority: "high" | "medium" | "low";
      task_source: "manual" | "ai";
      task_status: "todo" | "in_progress" | "in_review" | "done";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      contribution_event: ["completed", "reopened"],
      effort_size: ["S", "M", "L"],
      member_role: ["creator", "member"],
      task_priority: ["high", "medium", "low"],
      task_source: ["manual", "ai"],
      task_status: ["todo", "in_progress", "in_review", "done"],
    },
  },
} as const;
