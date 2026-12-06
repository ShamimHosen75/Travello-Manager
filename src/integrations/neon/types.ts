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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      account_mappings: {
        Row: {
          account_id: string
          created_at: string
          id: string
          mapping_key: string
          organization_id: string
          updated_at: string | null
        }
        Insert: {
          account_id: string
          created_at?: string
          id?: string
          mapping_key: string
          organization_id: string
          updated_at?: string | null
        }
        Update: {
          account_id?: string
          created_at?: string
          id?: string
          mapping_key?: string
          organization_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "account_mappings_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_mappings_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_trial_balance"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_mappings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      accounts: {
        Row: {
          code: string
          created_at: string
          currency: string | null
          id: string
          is_active: boolean
          is_system: boolean
          name: string
          organization_id: string
          parent_id: string | null
          type: Database["public"]["Enums"]["account_type"]
        }
        Insert: {
          code: string
          created_at?: string
          currency?: string | null
          id?: string
          is_active?: boolean
          is_system?: boolean
          name: string
          organization_id: string
          parent_id?: string | null
          type: Database["public"]["Enums"]["account_type"]
        }
        Update: {
          code?: string
          created_at?: string
          currency?: string | null
          id?: string
          is_active?: boolean
          is_system?: boolean
          name?: string
          organization_id?: string
          parent_id?: string | null
          type?: Database["public"]["Enums"]["account_type"]
        }
        Relationships: [
          {
            foreignKeyName: "accounts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounts_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounts_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "v_trial_balance"
            referencedColumns: ["account_id"]
          },
        ]
      }
      airline_fares: {
        Row: {
          airline_id: string
          cabin_class: Database["public"]["Enums"]["cabin_class"]
          created_at: string
          created_by: string | null
          currency: string
          destination: string
          id: string
          is_active: boolean
          organization_id: string
          origin: string
          selling_price: number
          supplier_base_fare: number
          supplier_fee: number
          supplier_tax: number
          trip_type: Database["public"]["Enums"]["trip_type"]
          updated_at: string | null
        }
        Insert: {
          airline_id: string
          cabin_class?: Database["public"]["Enums"]["cabin_class"]
          created_at?: string
          created_by?: string | null
          currency?: string
          destination: string
          id?: string
          is_active?: boolean
          organization_id: string
          origin: string
          selling_price?: number
          supplier_base_fare?: number
          supplier_fee?: number
          supplier_tax?: number
          trip_type?: Database["public"]["Enums"]["trip_type"]
          updated_at?: string | null
        }
        Update: {
          airline_id?: string
          cabin_class?: Database["public"]["Enums"]["cabin_class"]
          created_at?: string
          created_by?: string | null
          currency?: string
          destination?: string
          id?: string
          is_active?: boolean
          organization_id?: string
          origin?: string
          selling_price?: number
          supplier_base_fare?: number
          supplier_fee?: number
          supplier_tax?: number
          trip_type?: Database["public"]["Enums"]["trip_type"]
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "airline_fares_airline_id_fkey"
            columns: ["airline_id"]
            isOneToOne: false
            referencedRelation: "airlines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "airline_fares_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      airlines: {
        Row: {
          country: string | null
          created_at: string
          created_by: string | null
          default_supplier_id: string | null
          iata_code: string | null
          icao_code: string | null
          id: string
          is_active: boolean
          name: string
          notes: string | null
          organization_id: string
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          country?: string | null
          created_at?: string
          created_by?: string | null
          default_supplier_id?: string | null
          iata_code?: string | null
          icao_code?: string | null
          id?: string
          is_active?: boolean
          name: string
          notes?: string | null
          organization_id: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          country?: string | null
          created_at?: string
          created_by?: string | null
          default_supplier_id?: string | null
          iata_code?: string | null
          icao_code?: string | null
          id?: string
          is_active?: boolean
          name?: string
          notes?: string | null
          organization_id?: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "airlines_default_supplier_id_fkey"
            columns: ["default_supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "airlines_default_supplier_id_fkey"
            columns: ["default_supplier_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_ledger"
            referencedColumns: ["supplier_id"]
          },
          {
            foreignKeyName: "airlines_default_supplier_id_fkey"
            columns: ["default_supplier_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_payables"
            referencedColumns: ["supplier_id"]
          },
          {
            foreignKeyName: "airlines_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      api_keys: {
        Row: {
          created_at: string
          created_by: string | null
          environment: string
          id: string
          key_hash: string
          key_prefix: string
          last_used_at: string | null
          name: string
          organization_id: string
          revoked_at: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          environment?: string
          id?: string
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          name: string
          organization_id: string
          revoked_at?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          environment?: string
          id?: string
          key_hash?: string
          key_prefix?: string
          last_used_at?: string | null
          name?: string
          organization_id?: string
          revoked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "api_keys_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string
          entity_id: string | null
          entity_type: string | null
          id: string
          ip: string | null
          new_data: Json | null
          old_data: Json | null
          organization_id: string
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          ip?: string | null
          new_data?: Json | null
          old_data?: Json | null
          organization_id: string
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          ip?: string | null
          new_data?: Json | null
          old_data?: Json | null
          organization_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_transactions: {
        Row: {
          booking_id: string
          created_at: string
          created_by: string | null
          from_status: Database["public"]["Enums"]["booking_status"] | null
          id: string
          notes: string | null
          organization_id: string
          to_status: Database["public"]["Enums"]["booking_status"]
          txn_date: string
          txn_type: Database["public"]["Enums"]["booking_txn_type"]
        }
        Insert: {
          booking_id: string
          created_at?: string
          created_by?: string | null
          from_status?: Database["public"]["Enums"]["booking_status"] | null
          id?: string
          notes?: string | null
          organization_id: string
          to_status: Database["public"]["Enums"]["booking_status"]
          txn_date?: string
          txn_type: Database["public"]["Enums"]["booking_txn_type"]
        }
        Update: {
          booking_id?: string
          created_at?: string
          created_by?: string | null
          from_status?: Database["public"]["Enums"]["booking_status"] | null
          id?: string
          notes?: string | null
          organization_id?: string
          to_status?: Database["public"]["Enums"]["booking_status"]
          txn_date?: string
          txn_type?: Database["public"]["Enums"]["booking_txn_type"]
        }
        Relationships: [
          {
            foreignKeyName: "booking_transactions_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_transactions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          airline_id: string | null
          airline_name: string | null
          booking_date: string
          booking_no: string
          branch_id: string | null
          cabin_class: Database["public"]["Enums"]["cabin_class"]
          client_id: string
          created_at: string
          created_by: string | null
          currency: string
          departure_date: string | null
          destination: string | null
          estimated_cost: number
          gds: string | null
          hold_deadline: string | null
          hotel_check_in: string | null
          hotel_check_out: string | null
          hotel_name: string | null
          id: string
          organization_id: string
          origin: string | null
          passenger_id: string | null
          pax: number
          pnr: string | null
          quoted_fare: number
          remarks: string | null
          return_date: string | null
          status: Database["public"]["Enums"]["booking_status"]
          trip_type: Database["public"]["Enums"]["trip_type"]
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          airline_id?: string | null
          airline_name?: string | null
          booking_date?: string
          booking_no: string
          branch_id?: string | null
          cabin_class?: Database["public"]["Enums"]["cabin_class"]
          client_id: string
          created_at?: string
          created_by?: string | null
          currency?: string
          departure_date?: string | null
          destination?: string | null
          estimated_cost?: number
          gds?: string | null
          hold_deadline?: string | null
          hotel_check_in?: string | null
          hotel_check_out?: string | null
          hotel_name?: string | null
          id?: string
          organization_id: string
          origin?: string | null
          passenger_id?: string | null
          pax?: number
          pnr?: string | null
          quoted_fare?: number
          remarks?: string | null
          return_date?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          trip_type?: Database["public"]["Enums"]["trip_type"]
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          airline_id?: string | null
          airline_name?: string | null
          booking_date?: string
          booking_no?: string
          branch_id?: string | null
          cabin_class?: Database["public"]["Enums"]["cabin_class"]
          client_id?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          departure_date?: string | null
          destination?: string | null
          estimated_cost?: number
          gds?: string | null
          hold_deadline?: string | null
          hotel_check_in?: string | null
          hotel_check_out?: string | null
          hotel_name?: string | null
          id?: string
          organization_id?: string
          origin?: string | null
          passenger_id?: string | null
          pax?: number
          pnr?: string | null
          quoted_fare?: number
          remarks?: string | null
          return_date?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          trip_type?: Database["public"]["Enums"]["trip_type"]
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_airline_id_fkey"
            columns: ["airline_id"]
            isOneToOne: false
            referencedRelation: "airlines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_ledger"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "bookings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_passenger_id_fkey"
            columns: ["passenger_id"]
            isOneToOne: false
            referencedRelation: "passengers"
            referencedColumns: ["id"]
          },
        ]
      }
      branches: {
        Row: {
          address: string | null
          code: string | null
          created_at: string
          id: string
          is_active: boolean
          name: string
          organization_id: string
          phone: string | null
          updated_at: string | null
        }
        Insert: {
          address?: string | null
          code?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          organization_id: string
          phone?: string | null
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          code?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          organization_id?: string
          phone?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "branches_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      client_payments: {
        Row: {
          amount: number
          branch_id: string | null
          client_id: string
          created_at: string
          created_by: string | null
          financial_account_id: string
          id: string
          journal_entry_id: string | null
          method: Database["public"]["Enums"]["payment_method"]
          notes: string | null
          organization_id: string
          payment_no: string
          received_at: string
          reference: string | null
          status: Database["public"]["Enums"]["doc_status"]
          updated_at: string | null
        }
        Insert: {
          amount: number
          branch_id?: string | null
          client_id: string
          created_at?: string
          created_by?: string | null
          financial_account_id: string
          id?: string
          journal_entry_id?: string | null
          method?: Database["public"]["Enums"]["payment_method"]
          notes?: string | null
          organization_id: string
          payment_no: string
          received_at?: string
          reference?: string | null
          status?: Database["public"]["Enums"]["doc_status"]
          updated_at?: string | null
        }
        Update: {
          amount?: number
          branch_id?: string | null
          client_id?: string
          created_at?: string
          created_by?: string | null
          financial_account_id?: string
          id?: string
          journal_entry_id?: string | null
          method?: Database["public"]["Enums"]["payment_method"]
          notes?: string | null
          organization_id?: string
          payment_no?: string
          received_at?: string
          reference?: string | null
          status?: Database["public"]["Enums"]["doc_status"]
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_payments_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_payments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_payments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_ledger"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "client_payments_financial_account_id_fkey"
            columns: ["financial_account_id"]
            isOneToOne: false
            referencedRelation: "financial_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_payments_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_payments_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "v_client_statement"
            referencedColumns: ["entry_id"]
          },
          {
            foreignKeyName: "client_payments_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_statement"
            referencedColumns: ["entry_id"]
          },
          {
            foreignKeyName: "client_payments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          address: string | null
          branch_id: string | null
          client_code: string
          company: string | null
          country: string | null
          created_at: string
          created_by: string | null
          credit_limit: number
          email: string | null
          id: string
          name: string
          nid: string | null
          notes: string | null
          opening_balance: number
          organization_id: string
          passport_no: string | null
          phone: string | null
          phone_alt: string | null
          status: Database["public"]["Enums"]["party_status"]
          type: Database["public"]["Enums"]["client_type"]
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          address?: string | null
          branch_id?: string | null
          client_code: string
          company?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          credit_limit?: number
          email?: string | null
          id?: string
          name: string
          nid?: string | null
          notes?: string | null
          opening_balance?: number
          organization_id: string
          passport_no?: string | null
          phone?: string | null
          phone_alt?: string | null
          status?: Database["public"]["Enums"]["party_status"]
          type?: Database["public"]["Enums"]["client_type"]
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          address?: string | null
          branch_id?: string | null
          client_code?: string
          company?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          credit_limit?: number
          email?: string | null
          id?: string
          name?: string
          nid?: string | null
          notes?: string | null
          opening_balance?: number
          organization_id?: string
          passport_no?: string | null
          phone?: string | null
          phone_alt?: string | null
          status?: Database["public"]["Enums"]["party_status"]
          type?: Database["public"]["Enums"]["client_type"]
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clients_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clients_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      document_sequences: {
        Row: {
          doc_type: string
          next_value: number
          organization_id: string
          period: string
        }
        Insert: {
          doc_type: string
          next_value?: number
          organization_id: string
          period?: string
        }
        Update: {
          doc_type?: string
          next_value?: number
          organization_id?: string
          period?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_sequences_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_accounts: {
        Row: {
          account_id: string
          account_no: string | null
          bank_name: string | null
          created_at: string
          id: string
          is_active: boolean
          kind: Database["public"]["Enums"]["financial_account_kind"]
          name: string
          organization_id: string
          updated_at: string | null
        }
        Insert: {
          account_id: string
          account_no?: string | null
          bank_name?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          kind: Database["public"]["Enums"]["financial_account_kind"]
          name: string
          organization_id: string
          updated_at?: string | null
        }
        Update: {
          account_id?: string
          account_no?: string | null
          bank_name?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          kind?: Database["public"]["Enums"]["financial_account_kind"]
          name?: string
          organization_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financial_accounts_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_accounts_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_trial_balance"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "financial_accounts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      integrations: {
        Row: {
          config: Json
          connected_at: string | null
          connected_by: string | null
          created_at: string
          id: string
          is_connected: boolean
          organization_id: string
          provider: string
          updated_at: string
        }
        Insert: {
          config?: Json
          connected_at?: string | null
          connected_by?: string | null
          created_at?: string
          id?: string
          is_connected?: boolean
          organization_id: string
          provider: string
          updated_at?: string
        }
        Update: {
          config?: Json
          connected_at?: string | null
          connected_by?: string | null
          created_at?: string
          id?: string
          is_connected?: boolean
          organization_id?: string
          provider?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "integrations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_items: {
        Row: {
          created_at: string
          description: string
          id: string
          invoice_id: string
          item_type: Database["public"]["Enums"]["bill_item_type"]
          organization_id: string
          qty: number
          ref_id: string | null
          ref_table: string | null
          total: number
          unit_price: number
        }
        Insert: {
          created_at?: string
          description: string
          id?: string
          invoice_id: string
          item_type?: Database["public"]["Enums"]["bill_item_type"]
          organization_id: string
          qty?: number
          ref_id?: string | null
          ref_table?: string | null
          total?: number
          unit_price?: number
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          invoice_id?: string
          item_type?: Database["public"]["Enums"]["bill_item_type"]
          organization_id?: string
          qty?: number
          ref_id?: string | null
          ref_table?: string | null
          total?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "v_invoice_balances"
            referencedColumns: ["invoice_id"]
          },
          {
            foreignKeyName: "invoice_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          branch_id: string | null
          client_id: string
          created_at: string
          created_by: string | null
          discount: number
          due_date: string | null
          grand_total: number
          id: string
          invoice_date: string
          invoice_no: string
          journal_entry_id: string | null
          notes: string | null
          organization_id: string
          payment_status: Database["public"]["Enums"]["settlement_status"]
          posted_at: string | null
          reference: string | null
          reversal_entry_id: string | null
          status: Database["public"]["Enums"]["doc_status"]
          subtotal: number
          tax: number
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          branch_id?: string | null
          client_id: string
          created_at?: string
          created_by?: string | null
          discount?: number
          due_date?: string | null
          grand_total?: number
          id?: string
          invoice_date?: string
          invoice_no: string
          journal_entry_id?: string | null
          notes?: string | null
          organization_id: string
          payment_status?: Database["public"]["Enums"]["settlement_status"]
          posted_at?: string | null
          reference?: string | null
          reversal_entry_id?: string | null
          status?: Database["public"]["Enums"]["doc_status"]
          subtotal?: number
          tax?: number
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          branch_id?: string | null
          client_id?: string
          created_at?: string
          created_by?: string | null
          discount?: number
          due_date?: string | null
          grand_total?: number
          id?: string
          invoice_date?: string
          invoice_no?: string
          journal_entry_id?: string | null
          notes?: string | null
          organization_id?: string
          payment_status?: Database["public"]["Enums"]["settlement_status"]
          posted_at?: string | null
          reference?: string | null
          reversal_entry_id?: string | null
          status?: Database["public"]["Enums"]["doc_status"]
          subtotal?: number
          tax?: number
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_ledger"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "invoices_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "v_client_statement"
            referencedColumns: ["entry_id"]
          },
          {
            foreignKeyName: "invoices_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_statement"
            referencedColumns: ["entry_id"]
          },
          {
            foreignKeyName: "invoices_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_reversal_entry_id_fkey"
            columns: ["reversal_entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_reversal_entry_id_fkey"
            columns: ["reversal_entry_id"]
            isOneToOne: false
            referencedRelation: "v_client_statement"
            referencedColumns: ["entry_id"]
          },
          {
            foreignKeyName: "invoices_reversal_entry_id_fkey"
            columns: ["reversal_entry_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_statement"
            referencedColumns: ["entry_id"]
          },
        ]
      }
      journal_entries: {
        Row: {
          branch_id: string | null
          created_at: string
          entry_date: string
          entry_no: string
          id: string
          memo: string | null
          organization_id: string
          posted_at: string | null
          posted_by: string | null
          reversed_by_entry_id: string | null
          source_id: string | null
          source_type: string | null
          status: Database["public"]["Enums"]["journal_status"]
        }
        Insert: {
          branch_id?: string | null
          created_at?: string
          entry_date?: string
          entry_no: string
          id?: string
          memo?: string | null
          organization_id: string
          posted_at?: string | null
          posted_by?: string | null
          reversed_by_entry_id?: string | null
          source_id?: string | null
          source_type?: string | null
          status?: Database["public"]["Enums"]["journal_status"]
        }
        Update: {
          branch_id?: string | null
          created_at?: string
          entry_date?: string
          entry_no?: string
          id?: string
          memo?: string | null
          organization_id?: string
          posted_at?: string | null
          posted_by?: string | null
          reversed_by_entry_id?: string | null
          source_id?: string | null
          source_type?: string | null
          status?: Database["public"]["Enums"]["journal_status"]
        }
        Relationships: [
          {
            foreignKeyName: "journal_entries_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journal_entries_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journal_entries_reversed_by_entry_id_fkey"
            columns: ["reversed_by_entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journal_entries_reversed_by_entry_id_fkey"
            columns: ["reversed_by_entry_id"]
            isOneToOne: false
            referencedRelation: "v_client_statement"
            referencedColumns: ["entry_id"]
          },
          {
            foreignKeyName: "journal_entries_reversed_by_entry_id_fkey"
            columns: ["reversed_by_entry_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_statement"
            referencedColumns: ["entry_id"]
          },
        ]
      }
      journal_entry_lines: {
        Row: {
          account_id: string
          created_at: string
          credit: number
          debit: number
          entry_id: string
          id: string
          memo: string | null
          organization_id: string
          party_id: string | null
          party_type: string | null
        }
        Insert: {
          account_id: string
          created_at?: string
          credit?: number
          debit?: number
          entry_id: string
          id?: string
          memo?: string | null
          organization_id: string
          party_id?: string | null
          party_type?: string | null
        }
        Update: {
          account_id?: string
          created_at?: string
          credit?: number
          debit?: number
          entry_id?: string
          id?: string
          memo?: string | null
          organization_id?: string
          party_id?: string | null
          party_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "journal_entry_lines_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journal_entry_lines_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_trial_balance"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "journal_entry_lines_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journal_entry_lines_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "v_client_statement"
            referencedColumns: ["entry_id"]
          },
          {
            foreignKeyName: "journal_entry_lines_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_statement"
            referencedColumns: ["entry_id"]
          },
          {
            foreignKeyName: "journal_entry_lines_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_leads: {
        Row: {
          ad_name: string | null
          branch_id: string | null
          campaign_name: string | null
          client_id: string | null
          created_at: string
          email: string | null
          external_id: string | null
          form_name: string | null
          full_name: string | null
          id: string
          message: string | null
          organization_id: string
          phone: string | null
          raw: Json | null
          received_at: string
          source: Database["public"]["Enums"]["lead_source"]
          status: Database["public"]["Enums"]["lead_status"]
          updated_at: string
        }
        Insert: {
          ad_name?: string | null
          branch_id?: string | null
          campaign_name?: string | null
          client_id?: string | null
          created_at?: string
          email?: string | null
          external_id?: string | null
          form_name?: string | null
          full_name?: string | null
          id?: string
          message?: string | null
          organization_id: string
          phone?: string | null
          raw?: Json | null
          received_at?: string
          source?: Database["public"]["Enums"]["lead_source"]
          status?: Database["public"]["Enums"]["lead_status"]
          updated_at?: string
        }
        Update: {
          ad_name?: string | null
          branch_id?: string | null
          campaign_name?: string | null
          client_id?: string | null
          created_at?: string
          email?: string | null
          external_id?: string | null
          form_name?: string | null
          full_name?: string | null
          id?: string
          message?: string | null
          organization_id?: string
          phone?: string | null
          raw?: Json | null
          received_at?: string
          source?: Database["public"]["Enums"]["lead_source"]
          status?: Database["public"]["Enums"]["lead_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_leads_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_leads_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_leads_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_ledger"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "marketing_leads_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_webhook_events: {
        Row: {
          delivery_id: string | null
          event: string | null
          id: string
          organization_id: string | null
          payload: Json
          provider: string
          received_at: string
        }
        Insert: {
          delivery_id?: string | null
          event?: string | null
          id?: string
          organization_id?: string | null
          payload: Json
          provider: string
          received_at?: string
        }
        Update: {
          delivery_id?: string | null
          event?: string | null
          id?: string
          organization_id?: string | null
          payload?: Json
          provider?: string
          received_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_webhook_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      org_members: {
        Row: {
          branch_id: string | null
          created_at: string
          id: string
          is_active: boolean
          organization_id: string
          role_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          branch_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          organization_id: string
          role_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          branch_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          organization_id?: string
          role_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_members_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "org_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "org_members_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          address: string | null
          base_currency: string
          country: string | null
          created_at: string
          created_by: string | null
          email: string | null
          fy_start_month: number
          id: string
          invoice_prefix: string
          legal_name: string | null
          logo_path: string | null
          name: string
          phone: string | null
          status: Database["public"]["Enums"]["org_status"]
          tax_settings: Json
          timezone: string
          updated_at: string | null
          website: string | null
        }
        Insert: {
          address?: string | null
          base_currency?: string
          country?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          fy_start_month?: number
          id?: string
          invoice_prefix?: string
          legal_name?: string | null
          logo_path?: string | null
          name: string
          phone?: string | null
          status?: Database["public"]["Enums"]["org_status"]
          tax_settings?: Json
          timezone?: string
          updated_at?: string | null
          website?: string | null
        }
        Update: {
          address?: string | null
          base_currency?: string
          country?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          fy_start_month?: number
          id?: string
          invoice_prefix?: string
          legal_name?: string | null
          logo_path?: string | null
          name?: string
          phone?: string | null
          status?: Database["public"]["Enums"]["org_status"]
          tax_settings?: Json
          timezone?: string
          updated_at?: string | null
          website?: string | null
        }
        Relationships: []
      }
      package_transactions: {
        Row: {
          agency_service_charge: number
          created_at: string
          created_by: string | null
          customer_charge: number
          from_status: Database["public"]["Enums"]["package_status"] | null
          id: string
          journal_entry_id: string | null
          notes: string | null
          organization_id: string
          package_id: string
          penalty: number
          profit_delta: number
          refundable_amount: number
          supplier_cost_delta: number
          supplier_fee: number
          to_status: Database["public"]["Enums"]["package_status"]
          txn_date: string
          txn_type: Database["public"]["Enums"]["package_txn_type"]
        }
        Insert: {
          agency_service_charge?: number
          created_at?: string
          created_by?: string | null
          customer_charge?: number
          from_status?: Database["public"]["Enums"]["package_status"] | null
          id?: string
          journal_entry_id?: string | null
          notes?: string | null
          organization_id: string
          package_id: string
          penalty?: number
          profit_delta?: number
          refundable_amount?: number
          supplier_cost_delta?: number
          supplier_fee?: number
          to_status: Database["public"]["Enums"]["package_status"]
          txn_date?: string
          txn_type: Database["public"]["Enums"]["package_txn_type"]
        }
        Update: {
          agency_service_charge?: number
          created_at?: string
          created_by?: string | null
          customer_charge?: number
          from_status?: Database["public"]["Enums"]["package_status"] | null
          id?: string
          journal_entry_id?: string | null
          notes?: string | null
          organization_id?: string
          package_id?: string
          penalty?: number
          profit_delta?: number
          refundable_amount?: number
          supplier_cost_delta?: number
          supplier_fee?: number
          to_status?: Database["public"]["Enums"]["package_status"]
          txn_date?: string
          txn_type?: Database["public"]["Enums"]["package_txn_type"]
        }
        Relationships: [
          {
            foreignKeyName: "package_transactions_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "package_transactions_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "v_client_statement"
            referencedColumns: ["entry_id"]
          },
          {
            foreignKeyName: "package_transactions_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_statement"
            referencedColumns: ["entry_id"]
          },
          {
            foreignKeyName: "package_transactions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "package_transactions_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      packages: {
        Row: {
          booking_date: string
          booking_no: string
          branch_id: string | null
          client_id: string
          created_at: string
          created_by: string | null
          currency: string
          destination: string | null
          direct_expense: number
          discount: number
          end_date: string | null
          hotel_cost: number
          id: string
          invoice_id: string | null
          organization_id: string
          other_cost: number
          package_type: string | null
          passenger_id: string | null
          pax: number
          profit: number
          remarks: string | null
          selling_price: number
          service_charge: number
          start_date: string | null
          status: Database["public"]["Enums"]["package_status"]
          supplier_bill_id: string | null
          supplier_cost: number
          supplier_fee: number
          supplier_id: string | null
          title: string
          transport_cost: number
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          booking_date?: string
          booking_no: string
          branch_id?: string | null
          client_id: string
          created_at?: string
          created_by?: string | null
          currency?: string
          destination?: string | null
          direct_expense?: number
          discount?: number
          end_date?: string | null
          hotel_cost?: number
          id?: string
          invoice_id?: string | null
          organization_id: string
          other_cost?: number
          package_type?: string | null
          passenger_id?: string | null
          pax?: number
          profit?: number
          remarks?: string | null
          selling_price?: number
          service_charge?: number
          start_date?: string | null
          status?: Database["public"]["Enums"]["package_status"]
          supplier_bill_id?: string | null
          supplier_cost?: number
          supplier_fee?: number
          supplier_id?: string | null
          title: string
          transport_cost?: number
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          booking_date?: string
          booking_no?: string
          branch_id?: string | null
          client_id?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          destination?: string | null
          direct_expense?: number
          discount?: number
          end_date?: string | null
          hotel_cost?: number
          id?: string
          invoice_id?: string | null
          organization_id?: string
          other_cost?: number
          package_type?: string | null
          passenger_id?: string | null
          pax?: number
          profit?: number
          remarks?: string | null
          selling_price?: number
          service_charge?: number
          start_date?: string | null
          status?: Database["public"]["Enums"]["package_status"]
          supplier_bill_id?: string | null
          supplier_cost?: number
          supplier_fee?: number
          supplier_id?: string | null
          title?: string
          transport_cost?: number
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "packages_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packages_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packages_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_ledger"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "packages_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packages_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "v_invoice_balances"
            referencedColumns: ["invoice_id"]
          },
          {
            foreignKeyName: "packages_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packages_passenger_id_fkey"
            columns: ["passenger_id"]
            isOneToOne: false
            referencedRelation: "passengers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packages_supplier_bill_id_fkey"
            columns: ["supplier_bill_id"]
            isOneToOne: false
            referencedRelation: "supplier_bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packages_supplier_bill_id_fkey"
            columns: ["supplier_bill_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_bill_balances"
            referencedColumns: ["bill_id"]
          },
          {
            foreignKeyName: "packages_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packages_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_ledger"
            referencedColumns: ["supplier_id"]
          },
          {
            foreignKeyName: "packages_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_payables"
            referencedColumns: ["supplier_id"]
          },
        ]
      }
      passengers: {
        Row: {
          client_id: string
          created_at: string
          created_by: string | null
          dob: string | null
          full_name: string
          gender: string | null
          id: string
          is_active: boolean
          nationality: string | null
          notes: string | null
          organization_id: string
          passport_expiry: string | null
          passport_issue: string | null
          passport_no: string | null
          title: string | null
          updated_at: string | null
        }
        Insert: {
          client_id: string
          created_at?: string
          created_by?: string | null
          dob?: string | null
          full_name: string
          gender?: string | null
          id?: string
          is_active?: boolean
          nationality?: string | null
          notes?: string | null
          organization_id: string
          passport_expiry?: string | null
          passport_issue?: string | null
          passport_no?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          client_id?: string
          created_at?: string
          created_by?: string | null
          dob?: string | null
          full_name?: string
          gender?: string | null
          id?: string
          is_active?: boolean
          nationality?: string | null
          notes?: string | null
          organization_id?: string
          passport_expiry?: string | null
          passport_issue?: string | null
          passport_no?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "passengers_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "passengers_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_ledger"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "passengers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_allocations: {
        Row: {
          amount: number
          created_at: string
          id: string
          invoice_id: string
          organization_id: string
          payment_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          invoice_id: string
          organization_id: string
          payment_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          invoice_id?: string
          organization_id?: string
          payment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_allocations_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_allocations_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "v_invoice_balances"
            referencedColumns: ["invoice_id"]
          },
          {
            foreignKeyName: "payment_allocations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_allocations_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "client_payments"
            referencedColumns: ["id"]
          },
        ]
      }
      permissions: {
        Row: {
          category: string
          code: string
          description: string | null
        }
        Insert: {
          category: string
          code: string
          description?: string | null
        }
        Update: {
          category?: string
          code?: string
          description?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      role_permissions: {
        Row: {
          permission_code: string
          role_id: string
        }
        Insert: {
          permission_code: string
          role_id: string
        }
        Update: {
          permission_code?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_code_fkey"
            columns: ["permission_code"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "role_permissions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      roles: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_system: boolean
          name: string
          organization_id: string
          slug: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_system?: boolean
          name: string
          organization_id: string
          slug: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_system?: boolean
          name?: string
          organization_id?: string
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "roles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_bill_items: {
        Row: {
          bill_id: string
          created_at: string
          description: string
          id: string
          item_type: Database["public"]["Enums"]["bill_item_type"]
          organization_id: string
          qty: number
          ref_id: string | null
          ref_table: string | null
          total: number
          unit_cost: number
        }
        Insert: {
          bill_id: string
          created_at?: string
          description: string
          id?: string
          item_type?: Database["public"]["Enums"]["bill_item_type"]
          organization_id: string
          qty?: number
          ref_id?: string | null
          ref_table?: string | null
          total?: number
          unit_cost?: number
        }
        Update: {
          bill_id?: string
          created_at?: string
          description?: string
          id?: string
          item_type?: Database["public"]["Enums"]["bill_item_type"]
          organization_id?: string
          qty?: number
          ref_id?: string | null
          ref_table?: string | null
          total?: number
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "supplier_bill_items_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "supplier_bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_bill_items_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_bill_balances"
            referencedColumns: ["bill_id"]
          },
          {
            foreignKeyName: "supplier_bill_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_bills: {
        Row: {
          bill_date: string
          bill_no: string
          branch_id: string | null
          created_at: string
          created_by: string | null
          discount: number
          due_date: string | null
          grand_total: number
          id: string
          journal_entry_id: string | null
          notes: string | null
          organization_id: string
          payment_status: Database["public"]["Enums"]["settlement_status"]
          posted_at: string | null
          reference: string | null
          reversal_entry_id: string | null
          status: Database["public"]["Enums"]["doc_status"]
          subtotal: number
          supplier_id: string
          tax: number
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          bill_date?: string
          bill_no: string
          branch_id?: string | null
          created_at?: string
          created_by?: string | null
          discount?: number
          due_date?: string | null
          grand_total?: number
          id?: string
          journal_entry_id?: string | null
          notes?: string | null
          organization_id: string
          payment_status?: Database["public"]["Enums"]["settlement_status"]
          posted_at?: string | null
          reference?: string | null
          reversal_entry_id?: string | null
          status?: Database["public"]["Enums"]["doc_status"]
          subtotal?: number
          supplier_id: string
          tax?: number
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          bill_date?: string
          bill_no?: string
          branch_id?: string | null
          created_at?: string
          created_by?: string | null
          discount?: number
          due_date?: string | null
          grand_total?: number
          id?: string
          journal_entry_id?: string | null
          notes?: string | null
          organization_id?: string
          payment_status?: Database["public"]["Enums"]["settlement_status"]
          posted_at?: string | null
          reference?: string | null
          reversal_entry_id?: string | null
          status?: Database["public"]["Enums"]["doc_status"]
          subtotal?: number
          supplier_id?: string
          tax?: number
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_bills_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_bills_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_bills_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "v_client_statement"
            referencedColumns: ["entry_id"]
          },
          {
            foreignKeyName: "supplier_bills_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_statement"
            referencedColumns: ["entry_id"]
          },
          {
            foreignKeyName: "supplier_bills_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_bills_reversal_entry_id_fkey"
            columns: ["reversal_entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_bills_reversal_entry_id_fkey"
            columns: ["reversal_entry_id"]
            isOneToOne: false
            referencedRelation: "v_client_statement"
            referencedColumns: ["entry_id"]
          },
          {
            foreignKeyName: "supplier_bills_reversal_entry_id_fkey"
            columns: ["reversal_entry_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_statement"
            referencedColumns: ["entry_id"]
          },
          {
            foreignKeyName: "supplier_bills_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_bills_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_ledger"
            referencedColumns: ["supplier_id"]
          },
          {
            foreignKeyName: "supplier_bills_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_payables"
            referencedColumns: ["supplier_id"]
          },
        ]
      }
      supplier_payment_allocations: {
        Row: {
          amount: number
          bill_id: string
          created_at: string
          id: string
          organization_id: string
          payment_id: string
        }
        Insert: {
          amount: number
          bill_id: string
          created_at?: string
          id?: string
          organization_id: string
          payment_id: string
        }
        Update: {
          amount?: number
          bill_id?: string
          created_at?: string
          id?: string
          organization_id?: string
          payment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_payment_allocations_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "supplier_bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_payment_allocations_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_bill_balances"
            referencedColumns: ["bill_id"]
          },
          {
            foreignKeyName: "supplier_payment_allocations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_payment_allocations_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "supplier_payments"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_payments: {
        Row: {
          amount: number
          branch_id: string | null
          created_at: string
          created_by: string | null
          financial_account_id: string
          id: string
          journal_entry_id: string | null
          method: Database["public"]["Enums"]["payment_method"]
          notes: string | null
          organization_id: string
          paid_at: string
          payment_no: string
          reference: string | null
          status: Database["public"]["Enums"]["doc_status"]
          supplier_id: string
          updated_at: string | null
        }
        Insert: {
          amount: number
          branch_id?: string | null
          created_at?: string
          created_by?: string | null
          financial_account_id: string
          id?: string
          journal_entry_id?: string | null
          method?: Database["public"]["Enums"]["payment_method"]
          notes?: string | null
          organization_id: string
          paid_at?: string
          payment_no: string
          reference?: string | null
          status?: Database["public"]["Enums"]["doc_status"]
          supplier_id: string
          updated_at?: string | null
        }
        Update: {
          amount?: number
          branch_id?: string | null
          created_at?: string
          created_by?: string | null
          financial_account_id?: string
          id?: string
          journal_entry_id?: string | null
          method?: Database["public"]["Enums"]["payment_method"]
          notes?: string | null
          organization_id?: string
          paid_at?: string
          payment_no?: string
          reference?: string | null
          status?: Database["public"]["Enums"]["doc_status"]
          supplier_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_payments_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_payments_financial_account_id_fkey"
            columns: ["financial_account_id"]
            isOneToOne: false
            referencedRelation: "financial_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_payments_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_payments_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "v_client_statement"
            referencedColumns: ["entry_id"]
          },
          {
            foreignKeyName: "supplier_payments_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_statement"
            referencedColumns: ["entry_id"]
          },
          {
            foreignKeyName: "supplier_payments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_payments_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_payments_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_ledger"
            referencedColumns: ["supplier_id"]
          },
          {
            foreignKeyName: "supplier_payments_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_payables"
            referencedColumns: ["supplier_id"]
          },
        ]
      }
      suppliers: {
        Row: {
          address: string | null
          branch_id: string | null
          contact_person: string | null
          country: string | null
          created_at: string
          created_by: string | null
          credit_limit: number
          email: string | null
          id: string
          name: string
          notes: string | null
          opening_balance: number
          organization_id: string
          phone: string | null
          phone_alt: string | null
          status: Database["public"]["Enums"]["party_status"]
          supplier_code: string
          type: Database["public"]["Enums"]["supplier_type"]
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          address?: string | null
          branch_id?: string | null
          contact_person?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          credit_limit?: number
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          opening_balance?: number
          organization_id: string
          phone?: string | null
          phone_alt?: string | null
          status?: Database["public"]["Enums"]["party_status"]
          supplier_code: string
          type?: Database["public"]["Enums"]["supplier_type"]
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          address?: string | null
          branch_id?: string | null
          contact_person?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          credit_limit?: number
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          opening_balance?: number
          organization_id?: string
          phone?: string | null
          phone_alt?: string | null
          status?: Database["public"]["Enums"]["party_status"]
          supplier_code?: string
          type?: Database["public"]["Enums"]["supplier_type"]
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suppliers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      team_members: {
        Row: {
          created_at: string
          team_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          team_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          team_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_members_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          branch_id: string | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          lead_user_id: string | null
          name: string
          organization_id: string
          updated_at: string
        }
        Insert: {
          branch_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          lead_user_id?: string | null
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          branch_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          lead_user_id?: string | null
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teams_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teams_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_transactions: {
        Row: {
          agency_service_charge: number
          airline_penalty: number
          created_at: string
          created_by: string | null
          customer_charge: number
          fare_difference: number
          from_status: Database["public"]["Enums"]["ticket_status"] | null
          id: string
          journal_entry_id: string | null
          notes: string | null
          organization_id: string
          profit_delta: number
          refundable_amount: number
          supplier_cost_delta: number
          supplier_fee: number
          ticket_id: string
          to_status: Database["public"]["Enums"]["ticket_status"]
          txn_date: string
          txn_type: Database["public"]["Enums"]["ticket_txn_type"]
        }
        Insert: {
          agency_service_charge?: number
          airline_penalty?: number
          created_at?: string
          created_by?: string | null
          customer_charge?: number
          fare_difference?: number
          from_status?: Database["public"]["Enums"]["ticket_status"] | null
          id?: string
          journal_entry_id?: string | null
          notes?: string | null
          organization_id: string
          profit_delta?: number
          refundable_amount?: number
          supplier_cost_delta?: number
          supplier_fee?: number
          ticket_id: string
          to_status: Database["public"]["Enums"]["ticket_status"]
          txn_date?: string
          txn_type: Database["public"]["Enums"]["ticket_txn_type"]
        }
        Update: {
          agency_service_charge?: number
          airline_penalty?: number
          created_at?: string
          created_by?: string | null
          customer_charge?: number
          fare_difference?: number
          from_status?: Database["public"]["Enums"]["ticket_status"] | null
          id?: string
          journal_entry_id?: string | null
          notes?: string | null
          organization_id?: string
          profit_delta?: number
          refundable_amount?: number
          supplier_cost_delta?: number
          supplier_fee?: number
          ticket_id?: string
          to_status?: Database["public"]["Enums"]["ticket_status"]
          txn_date?: string
          txn_type?: Database["public"]["Enums"]["ticket_txn_type"]
        }
        Relationships: [
          {
            foreignKeyName: "ticket_transactions_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_transactions_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "v_client_statement"
            referencedColumns: ["entry_id"]
          },
          {
            foreignKeyName: "ticket_transactions_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_statement"
            referencedColumns: ["entry_id"]
          },
          {
            foreignKeyName: "ticket_transactions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_transactions_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      tickets: {
        Row: {
          airline_iata: string | null
          airline_id: string | null
          airline_name: string | null
          base_fare: number
          booking_id: string | null
          branch_id: string | null
          cabin_class: Database["public"]["Enums"]["cabin_class"]
          client_id: string
          created_at: string
          created_by: string | null
          currency: string
          departure_date: string | null
          destination: string | null
          direct_expense: number
          discount: number
          gds: string | null
          id: string
          invoice_id: string | null
          issue_date: string
          organization_id: string
          origin: string | null
          passenger_id: string | null
          pnr: string | null
          profit: number
          remarks: string | null
          return_date: string | null
          selling_price: number
          service_charge: number
          status: Database["public"]["Enums"]["ticket_status"]
          supplier_base_fare: number
          supplier_bill_id: string | null
          supplier_cost: number
          supplier_fee: number
          supplier_id: string | null
          supplier_tax: number
          tax: number
          ticket_no: string
          trip_type: Database["public"]["Enums"]["trip_type"]
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          airline_iata?: string | null
          airline_id?: string | null
          airline_name?: string | null
          base_fare?: number
          booking_id?: string | null
          branch_id?: string | null
          cabin_class?: Database["public"]["Enums"]["cabin_class"]
          client_id: string
          created_at?: string
          created_by?: string | null
          currency?: string
          departure_date?: string | null
          destination?: string | null
          direct_expense?: number
          discount?: number
          gds?: string | null
          id?: string
          invoice_id?: string | null
          issue_date?: string
          organization_id: string
          origin?: string | null
          passenger_id?: string | null
          pnr?: string | null
          profit?: number
          remarks?: string | null
          return_date?: string | null
          selling_price?: number
          service_charge?: number
          status?: Database["public"]["Enums"]["ticket_status"]
          supplier_base_fare?: number
          supplier_bill_id?: string | null
          supplier_cost?: number
          supplier_fee?: number
          supplier_id?: string | null
          supplier_tax?: number
          tax?: number
          ticket_no: string
          trip_type?: Database["public"]["Enums"]["trip_type"]
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          airline_iata?: string | null
          airline_id?: string | null
          airline_name?: string | null
          base_fare?: number
          booking_id?: string | null
          branch_id?: string | null
          cabin_class?: Database["public"]["Enums"]["cabin_class"]
          client_id?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          departure_date?: string | null
          destination?: string | null
          direct_expense?: number
          discount?: number
          gds?: string | null
          id?: string
          invoice_id?: string | null
          issue_date?: string
          organization_id?: string
          origin?: string | null
          passenger_id?: string | null
          pnr?: string | null
          profit?: number
          remarks?: string | null
          return_date?: string | null
          selling_price?: number
          service_charge?: number
          status?: Database["public"]["Enums"]["ticket_status"]
          supplier_base_fare?: number
          supplier_bill_id?: string | null
          supplier_cost?: number
          supplier_fee?: number
          supplier_id?: string | null
          supplier_tax?: number
          tax?: number
          ticket_no?: string
          trip_type?: Database["public"]["Enums"]["trip_type"]
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tickets_airline_id_fkey"
            columns: ["airline_id"]
            isOneToOne: false
            referencedRelation: "airlines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_ledger"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "tickets_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "v_invoice_balances"
            referencedColumns: ["invoice_id"]
          },
          {
            foreignKeyName: "tickets_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_passenger_id_fkey"
            columns: ["passenger_id"]
            isOneToOne: false
            referencedRelation: "passengers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_supplier_bill_id_fkey"
            columns: ["supplier_bill_id"]
            isOneToOne: false
            referencedRelation: "supplier_bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_supplier_bill_id_fkey"
            columns: ["supplier_bill_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_bill_balances"
            referencedColumns: ["bill_id"]
          },
          {
            foreignKeyName: "tickets_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_ledger"
            referencedColumns: ["supplier_id"]
          },
          {
            foreignKeyName: "tickets_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_payables"
            referencedColumns: ["supplier_id"]
          },
        ]
      }
      visa_applications: {
        Row: {
          application_no: string
          applied_date: string
          branch_id: string | null
          client_id: string
          country: string
          created_at: string
          created_by: string | null
          currency: string
          decision_date: string | null
          direct_expense: number
          discount: number
          embassy: string | null
          embassy_fee: number
          entry_type: string | null
          expected_date: string | null
          id: string
          invoice_id: string | null
          organization_id: string
          passenger_id: string | null
          profit: number
          remarks: string | null
          selling_price: number
          service_charge: number
          status: Database["public"]["Enums"]["visa_status"]
          submitted_date: string | null
          supplier_bill_id: string | null
          supplier_cost: number
          supplier_fee: number
          supplier_id: string | null
          supplier_ref: string | null
          updated_at: string | null
          updated_by: string | null
          visa_expiry_date: string | null
          visa_issue_date: string | null
          visa_number: string | null
          visa_type: string | null
        }
        Insert: {
          application_no: string
          applied_date?: string
          branch_id?: string | null
          client_id: string
          country: string
          created_at?: string
          created_by?: string | null
          currency?: string
          decision_date?: string | null
          direct_expense?: number
          discount?: number
          embassy?: string | null
          embassy_fee?: number
          entry_type?: string | null
          expected_date?: string | null
          id?: string
          invoice_id?: string | null
          organization_id: string
          passenger_id?: string | null
          profit?: number
          remarks?: string | null
          selling_price?: number
          service_charge?: number
          status?: Database["public"]["Enums"]["visa_status"]
          submitted_date?: string | null
          supplier_bill_id?: string | null
          supplier_cost?: number
          supplier_fee?: number
          supplier_id?: string | null
          supplier_ref?: string | null
          updated_at?: string | null
          updated_by?: string | null
          visa_expiry_date?: string | null
          visa_issue_date?: string | null
          visa_number?: string | null
          visa_type?: string | null
        }
        Update: {
          application_no?: string
          applied_date?: string
          branch_id?: string | null
          client_id?: string
          country?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          decision_date?: string | null
          direct_expense?: number
          discount?: number
          embassy?: string | null
          embassy_fee?: number
          entry_type?: string | null
          expected_date?: string | null
          id?: string
          invoice_id?: string | null
          organization_id?: string
          passenger_id?: string | null
          profit?: number
          remarks?: string | null
          selling_price?: number
          service_charge?: number
          status?: Database["public"]["Enums"]["visa_status"]
          submitted_date?: string | null
          supplier_bill_id?: string | null
          supplier_cost?: number
          supplier_fee?: number
          supplier_id?: string | null
          supplier_ref?: string | null
          updated_at?: string | null
          updated_by?: string | null
          visa_expiry_date?: string | null
          visa_issue_date?: string | null
          visa_number?: string | null
          visa_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "visa_applications_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visa_applications_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visa_applications_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_ledger"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "visa_applications_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visa_applications_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "v_invoice_balances"
            referencedColumns: ["invoice_id"]
          },
          {
            foreignKeyName: "visa_applications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visa_applications_passenger_id_fkey"
            columns: ["passenger_id"]
            isOneToOne: false
            referencedRelation: "passengers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visa_applications_supplier_bill_id_fkey"
            columns: ["supplier_bill_id"]
            isOneToOne: false
            referencedRelation: "supplier_bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visa_applications_supplier_bill_id_fkey"
            columns: ["supplier_bill_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_bill_balances"
            referencedColumns: ["bill_id"]
          },
          {
            foreignKeyName: "visa_applications_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visa_applications_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_ledger"
            referencedColumns: ["supplier_id"]
          },
          {
            foreignKeyName: "visa_applications_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_payables"
            referencedColumns: ["supplier_id"]
          },
        ]
      }
      visa_transactions: {
        Row: {
          agency_service_charge: number
          application_id: string
          created_at: string
          created_by: string | null
          customer_charge: number
          from_status: Database["public"]["Enums"]["visa_status"] | null
          id: string
          journal_entry_id: string | null
          notes: string | null
          organization_id: string
          penalty: number
          profit_delta: number
          refundable_amount: number
          supplier_cost_delta: number
          supplier_fee: number
          to_status: Database["public"]["Enums"]["visa_status"]
          txn_date: string
          txn_type: Database["public"]["Enums"]["visa_txn_type"]
        }
        Insert: {
          agency_service_charge?: number
          application_id: string
          created_at?: string
          created_by?: string | null
          customer_charge?: number
          from_status?: Database["public"]["Enums"]["visa_status"] | null
          id?: string
          journal_entry_id?: string | null
          notes?: string | null
          organization_id: string
          penalty?: number
          profit_delta?: number
          refundable_amount?: number
          supplier_cost_delta?: number
          supplier_fee?: number
          to_status: Database["public"]["Enums"]["visa_status"]
          txn_date?: string
          txn_type: Database["public"]["Enums"]["visa_txn_type"]
        }
        Update: {
          agency_service_charge?: number
          application_id?: string
          created_at?: string
          created_by?: string | null
          customer_charge?: number
          from_status?: Database["public"]["Enums"]["visa_status"] | null
          id?: string
          journal_entry_id?: string | null
          notes?: string | null
          organization_id?: string
          penalty?: number
          profit_delta?: number
          refundable_amount?: number
          supplier_cost_delta?: number
          supplier_fee?: number
          to_status?: Database["public"]["Enums"]["visa_status"]
          txn_date?: string
          txn_type?: Database["public"]["Enums"]["visa_txn_type"]
        }
        Relationships: [
          {
            foreignKeyName: "visa_transactions_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "v_visa_ledger"
            referencedColumns: ["application_id"]
          },
          {
            foreignKeyName: "visa_transactions_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "visa_applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visa_transactions_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visa_transactions_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "v_client_statement"
            referencedColumns: ["entry_id"]
          },
          {
            foreignKeyName: "visa_transactions_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_statement"
            referencedColumns: ["entry_id"]
          },
          {
            foreignKeyName: "visa_transactions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      webhooks: {
        Row: {
          created_at: string
          created_by: string | null
          events: string[]
          id: string
          is_active: boolean
          last_delivery_at: string | null
          name: string
          organization_id: string
          secret: string
          target_url: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          events?: string[]
          id?: string
          is_active?: boolean
          last_delivery_at?: string | null
          name: string
          organization_id: string
          secret?: string
          target_url: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          events?: string[]
          id?: string
          is_active?: boolean
          last_delivery_at?: string | null
          name?: string
          organization_id?: string
          secret?: string
          target_url?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "webhooks_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      v_client_ledger: {
        Row: {
          balance: number | null
          client_code: string | null
          client_id: string | null
          credit: number | null
          credit_limit: number | null
          due: number | null
          invoice_count: number | null
          invoiced: number | null
          name: string | null
          organization_id: string | null
          payment_count: number | null
          received: number | null
          status: Database["public"]["Enums"]["party_status"] | null
          type: Database["public"]["Enums"]["client_type"] | null
        }
        Relationships: [
          {
            foreignKeyName: "clients_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      v_client_receivables: {
        Row: {
          client_id: string | null
          organization_id: string | null
          receivable: number | null
        }
        Relationships: [
          {
            foreignKeyName: "journal_entry_lines_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      v_client_statement: {
        Row: {
          account_code: string | null
          account_name: string | null
          amount: number | null
          client_id: string | null
          credit: number | null
          debit: number | null
          entry_date: string | null
          entry_id: string | null
          entry_no: string | null
          memo: string | null
          organization_id: string | null
          source_type: string | null
          status: Database["public"]["Enums"]["journal_status"] | null
        }
        Relationships: [
          {
            foreignKeyName: "journal_entry_lines_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      v_invoice_balances: {
        Row: {
          balance: number | null
          client_id: string | null
          due_date: string | null
          grand_total: number | null
          invoice_date: string | null
          invoice_id: string | null
          invoice_no: string | null
          organization_id: string | null
          paid: number | null
          payment_status:
            | Database["public"]["Enums"]["settlement_status"]
            | null
          status: Database["public"]["Enums"]["doc_status"] | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_ledger"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "invoices_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      v_journal_lines: {
        Row: {
          account_code: string | null
          account_id: string | null
          account_name: string | null
          account_type: Database["public"]["Enums"]["account_type"] | null
          credit: number | null
          debit: number | null
          entry_date: string | null
          entry_id: string | null
          entry_no: string | null
          line_id: string | null
          line_memo: string | null
          memo: string | null
          organization_id: string | null
          party_id: string | null
          party_type: string | null
          posted_at: string | null
          reversed_by_entry_id: string | null
          source_id: string | null
          source_type: string | null
          status: Database["public"]["Enums"]["journal_status"] | null
        }
        Relationships: [
          {
            foreignKeyName: "journal_entries_reversed_by_entry_id_fkey"
            columns: ["reversed_by_entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journal_entries_reversed_by_entry_id_fkey"
            columns: ["reversed_by_entry_id"]
            isOneToOne: false
            referencedRelation: "v_client_statement"
            referencedColumns: ["entry_id"]
          },
          {
            foreignKeyName: "journal_entries_reversed_by_entry_id_fkey"
            columns: ["reversed_by_entry_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_statement"
            referencedColumns: ["entry_id"]
          },
          {
            foreignKeyName: "journal_entry_lines_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journal_entry_lines_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_trial_balance"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "journal_entry_lines_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journal_entry_lines_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "v_client_statement"
            referencedColumns: ["entry_id"]
          },
          {
            foreignKeyName: "journal_entry_lines_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_statement"
            referencedColumns: ["entry_id"]
          },
          {
            foreignKeyName: "journal_entry_lines_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      v_supplier_bill_balances: {
        Row: {
          balance: number | null
          bill_date: string | null
          bill_id: string | null
          bill_no: string | null
          due_date: string | null
          grand_total: number | null
          organization_id: string | null
          paid: number | null
          payment_status:
            | Database["public"]["Enums"]["settlement_status"]
            | null
          status: Database["public"]["Enums"]["doc_status"] | null
          supplier_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_bills_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_bills_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_bills_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_ledger"
            referencedColumns: ["supplier_id"]
          },
          {
            foreignKeyName: "supplier_bills_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_payables"
            referencedColumns: ["supplier_id"]
          },
        ]
      }
      v_supplier_ledger: {
        Row: {
          balance: number | null
          bill_count: number | null
          billed: number | null
          credit: number | null
          credit_limit: number | null
          due: number | null
          name: string | null
          organization_id: string | null
          paid: number | null
          payment_count: number | null
          status: Database["public"]["Enums"]["party_status"] | null
          supplier_code: string | null
          supplier_id: string | null
          type: Database["public"]["Enums"]["supplier_type"] | null
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      v_supplier_payables: {
        Row: {
          name: string | null
          organization_id: string | null
          payable: number | null
          supplier_code: string | null
          supplier_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      v_supplier_statement: {
        Row: {
          account_code: string | null
          account_name: string | null
          amount: number | null
          credit: number | null
          debit: number | null
          entry_date: string | null
          entry_id: string | null
          entry_no: string | null
          memo: string | null
          organization_id: string | null
          source_type: string | null
          status: Database["public"]["Enums"]["journal_status"] | null
          supplier_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "journal_entry_lines_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      v_trial_balance: {
        Row: {
          account_id: string | null
          balance: number | null
          code: string | null
          name: string | null
          organization_id: string | null
          total_credit: number | null
          total_debit: number | null
          type: Database["public"]["Enums"]["account_type"] | null
        }
        Relationships: [
          {
            foreignKeyName: "journal_entry_lines_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      v_visa_ledger: {
        Row: {
          application_id: string | null
          application_no: string | null
          applied_date: string | null
          client_due: number | null
          client_id: string | null
          client_name: string | null
          client_paid: number | null
          client_payment_status:
            | Database["public"]["Enums"]["settlement_status"]
            | null
          country: string | null
          direct_expense: number | null
          discount: number | null
          invoice_id: string | null
          invoice_no: string | null
          invoice_status: Database["public"]["Enums"]["doc_status"] | null
          organization_id: string | null
          profit: number | null
          selling_price: number | null
          service_charge: number | null
          status: Database["public"]["Enums"]["visa_status"] | null
          supplier_bill_id: string | null
          supplier_bill_no: string | null
          supplier_bill_status: Database["public"]["Enums"]["doc_status"] | null
          supplier_cost: number | null
          supplier_id: string | null
          supplier_name: string | null
          supplier_payment_status:
            | Database["public"]["Enums"]["settlement_status"]
            | null
        }
        Relationships: [
          {
            foreignKeyName: "visa_applications_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visa_applications_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_client_ledger"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "visa_applications_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visa_applications_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "v_invoice_balances"
            referencedColumns: ["invoice_id"]
          },
          {
            foreignKeyName: "visa_applications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visa_applications_supplier_bill_id_fkey"
            columns: ["supplier_bill_id"]
            isOneToOne: false
            referencedRelation: "supplier_bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visa_applications_supplier_bill_id_fkey"
            columns: ["supplier_bill_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_bill_balances"
            referencedColumns: ["bill_id"]
          },
          {
            foreignKeyName: "visa_applications_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visa_applications_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_ledger"
            referencedColumns: ["supplier_id"]
          },
          {
            foreignKeyName: "visa_applications_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "v_supplier_payables"
            referencedColumns: ["supplier_id"]
          },
        ]
      }
    }
    Functions: {
      account_id_by_code: {
        Args: { _code: string; _org: string }
        Returns: string
      }
      booking_lifecycle_action: {
        Args: {
          _action: Database["public"]["Enums"]["booking_txn_type"]
          _booking_id: string
          _hold_deadline?: string
          _notes?: string
          _org: string
          _txn_date?: string
        }
        Returns: string
      }
      create_account: {
        Args: {
          _code: string
          _currency?: string
          _name: string
          _org: string
          _parent_id?: string
          _type: Database["public"]["Enums"]["account_type"]
        }
        Returns: string
      }
      create_airline: {
        Args: {
          _country?: string
          _default_supplier_id?: string
          _iata_code?: string
          _icao_code?: string
          _name: string
          _notes?: string
          _org: string
        }
        Returns: string
      }
      create_api_key: {
        Args: { _environment?: string; _name: string; _org: string }
        Returns: string
      }
      create_booking: {
        Args: {
          _airline_id?: string
          _booking_date?: string
          _cabin_class?: Database["public"]["Enums"]["cabin_class"]
          _client_id: string
          _departure_date?: string
          _destination?: string
          _estimated_cost?: number
          _gds?: string
          _hold_deadline?: string
          _org: string
          _origin?: string
          _passenger_id?: string
          _pax?: number
          _pnr?: string
          _quoted_fare?: number
          _remarks?: string
          _return_date?: string
          _status?: Database["public"]["Enums"]["booking_status"]
          _trip_type?: Database["public"]["Enums"]["trip_type"]
        }
        Returns: string
      }
      create_booking_with_hotel: {
        Args: {
          _airline_id?: string
          _booking_date?: string
          _cabin_class?: Database["public"]["Enums"]["cabin_class"]
          _client_id: string
          _departure_date?: string
          _destination?: string
          _estimated_cost?: number
          _gds?: string
          _hold_deadline?: string
          _hotel_check_in?: string
          _hotel_check_out?: string
          _hotel_name?: string
          _org: string
          _origin?: string
          _passenger_id?: string
          _pax?: number
          _pnr?: string
          _quoted_fare?: number
          _remarks?: string
          _return_date?: string
          _status?: Database["public"]["Enums"]["booking_status"]
          _trip_type?: Database["public"]["Enums"]["trip_type"]
        }
        Returns: string
      }
      create_client: {
        Args: {
          _address?: string
          _company?: string
          _country?: string
          _credit_limit?: number
          _email?: string
          _name: string
          _notes?: string
          _opening_balance?: number
          _org: string
          _phone?: string
          _type?: Database["public"]["Enums"]["client_type"]
        }
        Returns: string
      }
      create_client_payment: {
        Args: {
          _allocations?: Json
          _amount: number
          _client_id: string
          _financial_account_id: string
          _method?: Database["public"]["Enums"]["payment_method"]
          _notes?: string
          _org: string
          _received_at?: string
          _reference?: string
        }
        Returns: string
      }
      create_financial_account: {
        Args: {
          _account_id: string
          _account_no?: string
          _bank_name?: string
          _kind: Database["public"]["Enums"]["financial_account_kind"]
          _name: string
          _org: string
        }
        Returns: string
      }
      create_invoice: {
        Args: {
          _client_id: string
          _discount?: number
          _due_date?: string
          _invoice_date?: string
          _items: Json
          _notes?: string
          _org: string
          _reference?: string
          _tax?: number
        }
        Returns: string
      }
      create_invoice_from_sales: {
        Args: {
          _client_id: string
          _due_date?: string
          _invoice_date?: string
          _org: string
          _package_ids?: string[]
          _reference?: string
          _ticket_ids?: string[]
          _visa_ids?: string[]
        }
        Returns: string
      }
      create_manual_journal: {
        Args: { _entry_date: string; _lines: Json; _memo: string; _org: string }
        Returns: string
      }
      create_organization: {
        Args: {
          _base_currency?: string
          _country?: string
          _full_name?: string
          _name: string
        }
        Returns: string
      }
      create_package: {
        Args: {
          _booking_date?: string
          _client_id: string
          _destination?: string
          _direct_expense?: number
          _discount?: number
          _end_date?: string
          _hotel_cost?: number
          _org: string
          _other_cost?: number
          _package_type?: string
          _passenger_id?: string
          _pax?: number
          _remarks?: string
          _selling_price?: number
          _service_charge?: number
          _start_date?: string
          _status?: Database["public"]["Enums"]["package_status"]
          _supplier_fee?: number
          _supplier_id?: string
          _title: string
          _transport_cost?: number
        }
        Returns: string
      }
      create_role: {
        Args: {
          _copy_from?: string
          _description?: string
          _name: string
          _org: string
        }
        Returns: string
      }
      create_supplier: {
        Args: {
          _address?: string
          _contact_person?: string
          _country?: string
          _credit_limit?: number
          _email?: string
          _name: string
          _notes?: string
          _opening_balance?: number
          _org: string
          _phone?: string
          _type?: Database["public"]["Enums"]["supplier_type"]
        }
        Returns: string
      }
      create_supplier_bill: {
        Args: {
          _bill_date?: string
          _discount?: number
          _due_date?: string
          _items: Json
          _notes?: string
          _org: string
          _reference?: string
          _supplier_id: string
          _tax?: number
        }
        Returns: string
      }
      create_supplier_bill_from_packages: {
        Args: {
          _bill_date?: string
          _due_date?: string
          _org: string
          _package_ids: string[]
          _reference?: string
          _supplier_id: string
        }
        Returns: string
      }
      create_supplier_bill_from_tickets: {
        Args: {
          _bill_date?: string
          _due_date?: string
          _org: string
          _reference?: string
          _supplier_id: string
          _ticket_ids: string[]
        }
        Returns: string
      }
      create_supplier_bill_from_visas: {
        Args: {
          _bill_date?: string
          _due_date?: string
          _org: string
          _reference?: string
          _supplier_id: string
          _visa_ids: string[]
        }
        Returns: string
      }
      create_supplier_payment: {
        Args: {
          _allocations?: Json
          _amount: number
          _financial_account_id: string
          _method?: Database["public"]["Enums"]["payment_method"]
          _notes?: string
          _org: string
          _paid_at?: string
          _reference?: string
          _supplier_id: string
        }
        Returns: string
      }
      create_ticket: {
        Args: {
          _airline_iata?: string
          _airline_id?: string
          _airline_name?: string
          _cabin_class?: Database["public"]["Enums"]["cabin_class"]
          _client_id: string
          _departure_date?: string
          _destination?: string
          _direct_expense?: number
          _discount?: number
          _gds?: string
          _issue_date?: string
          _org: string
          _origin?: string
          _passenger_id?: string
          _pnr?: string
          _remarks?: string
          _return_date?: string
          _selling_price?: number
          _service_charge?: number
          _status?: Database["public"]["Enums"]["ticket_status"]
          _supplier_base_fare?: number
          _supplier_fee?: number
          _supplier_tax?: number
          _trip_type?: Database["public"]["Enums"]["trip_type"]
        }
        Returns: string
      }
      create_ticket_quick: {
        Args: {
          _airline_name?: string
          _client_id: string
          _departure_date?: string
          _destination?: string
          _discount?: number
          _org: string
          _origin?: string
          _passenger_id?: string
          _pnr?: string
          _remarks?: string
          _selling_price?: number
          _service_charge?: number
          _supplier_cost?: number
          _trip_type?: Database["public"]["Enums"]["trip_type"]
        }
        Returns: string
      }
      create_visa_application: {
        Args: {
          _applied_date?: string
          _client_id: string
          _country: string
          _direct_expense?: number
          _discount?: number
          _embassy?: string
          _embassy_fee?: number
          _entry_type?: string
          _expected_date?: string
          _org: string
          _passenger_id?: string
          _remarks?: string
          _selling_price?: number
          _service_charge?: number
          _status?: Database["public"]["Enums"]["visa_status"]
          _supplier_fee?: number
          _supplier_id?: string
          _supplier_ref?: string
          _visa_type?: string
        }
        Returns: string
      }
      current_org_ids: { Args: never; Returns: string[] }
      dashboard_charts: {
        Args: { _months?: number; _org: string }
        Returns: Json
      }
      dashboard_kpis: { Args: { _month?: string; _org: string }; Returns: Json }
      has_permission: {
        Args: { _code: string; _org: string; _user_id: string }
        Returns: boolean
      }
      issue_ticket_from_booking: {
        Args: {
          _booking_id: string
          _direct_expense: number
          _discount: number
          _issue_date?: string
          _org: string
          _remarks?: string
          _selling_price: number
          _service_charge: number
          _supplier_base_fare: number
          _supplier_fee: number
          _supplier_tax: number
        }
        Returns: string
      }
      mapped_account: {
        Args: { _fallback_code: string; _key: string; _org: string }
        Returns: string
      }
      mapping_expected_type: {
        Args: { _key: string }
        Returns: Database["public"]["Enums"]["account_type"]
      }
      list_expenses: {
        Args: { _from?: string; _org: string; _to?: string }
        Returns: {
          amount: number
          entry_date: string
          entry_id: string
          entry_no: string
          expense_account: string
          expense_account_id: string
          memo: string
          paid_from: string
          status: Database["public"]["Enums"]["journal_status"]
        }[]
      }
      next_document_number: {
        Args: { _doc_type: string; _org: string; _period?: string }
        Returns: number
      }
      package_lifecycle_action: {
        Args: {
          _action: Database["public"]["Enums"]["package_txn_type"]
          _agency_service_charge?: number
          _customer_charge?: number
          _notes?: string
          _org: string
          _package_id: string
          _penalty?: number
          _refundable_amount?: number
          _supplier_fee?: number
          _txn_date?: string
        }
        Returns: string
      }
      post_invoice: {
        Args: { _invoice_id: string; _org: string }
        Returns: string
      }
      post_journal: {
        Args: {
          _entry_date: string
          _lines: Json
          _memo: string
          _org: string
          _source_id: string
          _source_type: string
        }
        Returns: string
      }
      post_supplier_bill: {
        Args: { _bill_id: string; _org: string }
        Returns: string
      }
      record_expense: {
        Args: {
          _amount: number
          _expense_account_id: string
          _expense_date?: string
          _financial_account_id: string
          _memo?: string
          _org: string
        }
        Returns: string
      }
      recompute_bill_payment_status: {
        Args: { _bill_id: string }
        Returns: undefined
      }
      recompute_invoice_payment_status: {
        Args: { _invoice_id: string }
        Returns: undefined
      }
      reverse_journal: {
        Args: { _entry_id: string; _org: string; _reason?: string }
        Returns: string
      }
      revoke_api_key: {
        Args: { _key_id: string; _org: string }
        Returns: undefined
      }
      seed_org_defaults: { Args: { _org: string }; Returns: undefined }
      set_account_mapping: {
        Args: { _account_id: string; _key: string; _org: string }
        Returns: string
      }
      set_member_active: {
        Args: { _active: boolean; _member: string; _org: string }
        Returns: undefined
      }
      set_member_branch: {
        Args: { _branch: string; _member: string; _org: string }
        Returns: undefined
      }
      set_member_role: {
        Args: { _member: string; _org: string; _role: string }
        Returns: undefined
      }
      set_role_permissions: {
        Args: { _codes: string[]; _org: string; _role: string }
        Returns: undefined
      }
      ticket_lifecycle_action: {
        Args: {
          _action: Database["public"]["Enums"]["ticket_txn_type"]
          _agency_service_charge?: number
          _airline_penalty?: number
          _customer_charge?: number
          _fare_difference?: number
          _notes?: string
          _org: string
          _refundable_amount?: number
          _supplier_fee?: number
          _ticket_id: string
          _txn_date?: string
        }
        Returns: string
      }
      update_account: {
        Args: {
          _account_id: string
          _code?: string
          _is_active?: boolean
          _name?: string
          _org: string
          _parent_id?: string
        }
        Returns: string
      }
      update_financial_account: {
        Args: {
          _account_id?: string
          _account_no?: string
          _bank_name?: string
          _financial_account_id: string
          _is_active?: boolean
          _name?: string
          _org: string
        }
        Returns: string
      }
      upsert_airline_fare: {
        Args: {
          _airline_id: string
          _cabin_class?: Database["public"]["Enums"]["cabin_class"]
          _destination: string
          _org: string
          _origin: string
          _selling_price?: number
          _supplier_base_fare?: number
          _supplier_fee?: number
          _supplier_tax?: number
          _trip_type?: Database["public"]["Enums"]["trip_type"]
        }
        Returns: string
      }
      visa_lifecycle_action: {
        Args: {
          _action: Database["public"]["Enums"]["visa_txn_type"]
          _agency_service_charge?: number
          _application_id: string
          _customer_charge?: number
          _notes?: string
          _org: string
          _penalty?: number
          _refundable_amount?: number
          _supplier_fee?: number
          _txn_date?: string
          _visa_expiry_date?: string
          _visa_issue_date?: string
          _visa_number?: string
        }
        Returns: string
      }
      void_invoice: {
        Args: { _invoice_id: string; _org: string; _reason?: string }
        Returns: string
      }
      void_supplier_bill: {
        Args: { _bill_id: string; _org: string; _reason?: string }
        Returns: string
      }
    }
    Enums: {
      account_type:
        | "asset"
        | "liability"
        | "equity"
        | "revenue"
        | "cost_of_sales"
        | "expense"
      bill_item_type: "ticket" | "visa" | "package" | "other"
      booking_status:
        | "inquiry"
        | "held"
        | "confirmed"
        | "ticketed"
        | "expired"
        | "cancelled"
      booking_txn_type:
        | "create"
        | "hold"
        | "confirm"
        | "ticket"
        | "expire"
        | "cancel"
      cabin_class: "economy" | "premium_economy" | "business" | "first"
      client_type: "individual" | "corporate" | "agent" | "sub_agent"
      doc_status: "draft" | "posted" | "void" | "cancelled"
      financial_account_kind: "cash" | "bank" | "mobile"
      journal_status: "draft" | "posted" | "reversed"
      lead_source: "whatsapp" | "meta_ads" | "meta_leads" | "manual"
      lead_status: "new" | "contacted" | "qualified" | "converted" | "lost"
      org_status: "active" | "suspended" | "trial"
      package_status:
        | "draft"
        | "confirmed"
        | "in_progress"
        | "completed"
        | "cancelled"
        | "refunded"
      package_txn_type:
        | "create"
        | "confirm"
        | "start"
        | "complete"
        | "cancel"
        | "refund"
      party_status: "active" | "inactive" | "blocked"
      payment_method: "cash" | "bank" | "mobile" | "card" | "cheque" | "gateway"
      settlement_status: "unpaid" | "partial" | "paid"
      supplier_type:
        | "airline"
        | "gds"
        | "visa"
        | "hotel"
        | "tour_operator"
        | "transport"
        | "other"
      ticket_status:
        | "booked"
        | "issued"
        | "reissued"
        | "void"
        | "cancelled"
        | "refund_requested"
        | "refunded"
      ticket_txn_type:
        | "issue"
        | "reissue"
        | "void"
        | "cancel"
        | "refund_request"
        | "refund"
      trip_type: "oneway" | "round" | "multicity"
      visa_status:
        | "draft"
        | "submitted"
        | "in_process"
        | "approved"
        | "rejected"
        | "delivered"
        | "cancelled"
        | "refunded"
      visa_txn_type:
        | "create"
        | "submit"
        | "process"
        | "approve"
        | "reject"
        | "deliver"
        | "cancel"
        | "refund"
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
      account_type: [
        "asset",
        "liability",
        "equity",
        "revenue",
        "cost_of_sales",
        "expense",
      ],
      bill_item_type: ["ticket", "visa", "package", "other"],
      booking_status: [
        "inquiry",
        "held",
        "confirmed",
        "ticketed",
        "expired",
        "cancelled",
      ],
      booking_txn_type: [
        "create",
        "hold",
        "confirm",
        "ticket",
        "expire",
        "cancel",
      ],
      cabin_class: ["economy", "premium_economy", "business", "first"],
      client_type: ["individual", "corporate", "agent", "sub_agent"],
      doc_status: ["draft", "posted", "void", "cancelled"],
      financial_account_kind: ["cash", "bank", "mobile"],
      journal_status: ["draft", "posted", "reversed"],
      lead_source: ["whatsapp", "meta_ads", "meta_leads", "manual"],
      lead_status: ["new", "contacted", "qualified", "converted", "lost"],
      org_status: ["active", "suspended", "trial"],
      package_status: [
        "draft",
        "confirmed",
        "in_progress",
        "completed",
        "cancelled",
        "refunded",
      ],
      package_txn_type: [
        "create",
        "confirm",
        "start",
        "complete",
        "cancel",
        "refund",
      ],
      party_status: ["active", "inactive", "blocked"],
      payment_method: ["cash", "bank", "mobile", "card", "cheque", "gateway"],
      settlement_status: ["unpaid", "partial", "paid"],
      supplier_type: [
        "airline",
        "gds",
        "visa",
        "hotel",
        "tour_operator",
        "transport",
        "other",
      ],
      ticket_status: [
        "booked",
        "issued",
        "reissued",
        "void",
        "cancelled",
        "refund_requested",
        "refunded",
      ],
      ticket_txn_type: [
        "issue",
        "reissue",
        "void",
        "cancel",
        "refund_request",
        "refund",
      ],
      trip_type: ["oneway", "round", "multicity"],
      visa_status: [
        "draft",
        "submitted",
        "in_process",
        "approved",
        "rejected",
        "delivered",
        "cancelled",
        "refunded",
      ],
      visa_txn_type: [
        "create",
        "submit",
        "process",
        "approve",
        "reject",
        "deliver",
        "cancel",
        "refund",
      ],
    },
  },
} as const
