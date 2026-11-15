
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "audit_log": {
                  Row: {
                    "action": string,"actor_id": string | null,"at": string,"entity": string,"entity_id": string,"id": number,"new_value": Json | null,"old_value": Json | null,"reason": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"at"?: string,"entity": string,"entity_id": string,"id"?: never,"new_value"?: Json | null,"old_value"?: Json | null,"reason"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"at"?: string,"entity"?: string,"entity_id"?: string,"id"?: never,"new_value"?: Json | null,"old_value"?: Json | null,"reason"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_log_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "occupants"
      referencedColumns: ["id"]
    }
                  ]
                },"bill_categories": {
                  Row: {
                    "billing_day": number,"code": string,"default_amount_sen": number | null,"due_day": number,"kind": string,"name": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "billing_day": number,"code": string,"default_amount_sen"?: number | null,"due_day": number,"kind": string,"name": string,"sort_order": number,"updated_at"?: string
                  }
                  Update: {
                    "billing_day"?: number,"code"?: string,"default_amount_sen"?: number | null,"due_day"?: number,"kind"?: string,"name"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"bills": {
                  Row: {
                    "billed_on": string,"billing_month": string,"category_code": string,"created_by": string | null,"due_date": string,"id": string,"locked_at": string | null,"occupant_count": number | null,"share_sen": number | null,"statement_path": string | null,"surplus_sen": number | null,"total_sen": number | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "billed_on": string,"billing_month": string,"category_code": string,"created_by"?: string | null,"due_date": string,"id"?: string,"locked_at"?: string | null,"occupant_count"?: number | null,"share_sen"?: number | null,"statement_path"?: string | null,"surplus_sen"?: never,"total_sen"?: number | null,"updated_at"?: string
                  }
                  Update: {
                    "billed_on"?: string,"billing_month"?: string,"category_code"?: string,"created_by"?: string | null,"due_date"?: string,"id"?: string,"locked_at"?: string | null,"occupant_count"?: number | null,"share_sen"?: number | null,"statement_path"?: string | null,"surplus_sen"?: never,"total_sen"?: number | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bills_category_code_fkey"
      columns: ["category_code"]
isOneToOne: false
      referencedRelation: "bill_categories"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "bills_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "occupants"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "bill_id": string | null,"created_at": string,"id": string,"kind": string,"occupant_id": string,"payload": NonNullable<Json>,"payment_id": string | null,"read_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "bill_id"?: string | null,"created_at"?: string,"id"?: string,"kind": string,"occupant_id": string,"payload"?: NonNullable<Json>,"payment_id"?: string | null,"read_at"?: string | null
                  }
                  Update: {
                    "bill_id"?: string | null,"created_at"?: string,"id"?: string,"kind"?: string,"occupant_id"?: string,"payload"?: NonNullable<Json>,"payment_id"?: string | null,"read_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_bill_id_fkey"
      columns: ["bill_id"]
isOneToOne: false
      referencedRelation: "bill_summary"
      referencedColumns: ["bill_id"]
    },{
      foreignKeyName: "notifications_bill_id_fkey"
      columns: ["bill_id"]
isOneToOne: false
      referencedRelation: "bills"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_occupant_id_fkey"
      columns: ["occupant_id"]
isOneToOne: false
      referencedRelation: "occupants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: false
      referencedRelation: "obligation_status"
      referencedColumns: ["payment_id"]
    },{
      foreignKeyName: "notifications_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["id"]
    }
                  ]
                },"obligations": {
                  Row: {
                    "amount_sen": number,"bill_id": string,"id": string,"occupant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_sen": number,"bill_id": string,"id"?: string,"occupant_id": string
                  }
                  Update: {
                    "amount_sen"?: number,"bill_id"?: string,"id"?: string,"occupant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "obligations_bill_id_fkey"
      columns: ["bill_id"]
isOneToOne: false
      referencedRelation: "bill_summary"
      referencedColumns: ["bill_id"]
    },{
      foreignKeyName: "obligations_bill_id_fkey"
      columns: ["bill_id"]
isOneToOne: false
      referencedRelation: "bills"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "obligations_occupant_id_fkey"
      columns: ["occupant_id"]
isOneToOne: false
      referencedRelation: "occupants"
      referencedColumns: ["id"]
    }
                  ]
                },"occupants": {
                  Row: {
                    "display_order": number,"full_name": string,"id": string,"is_active": boolean,"is_admin": boolean,"joined_on": string,"left_on": string | null,"must_change_password": boolean,"phone": string | null,"updated_at": string,"username": string
                  }
                  ComputedFields: never
                  Insert: {
                    "display_order"?: never,"full_name": string,"id": string,"is_active"?: boolean,"is_admin"?: boolean,"joined_on"?: string,"left_on"?: string | null,"must_change_password"?: boolean,"phone"?: string | null,"updated_at"?: string,"username": string
                  }
                  Update: {
                    "display_order"?: never,"full_name"?: string,"id"?: string,"is_active"?: boolean,"is_admin"?: boolean,"joined_on"?: string,"left_on"?: string | null,"must_change_password"?: boolean,"phone"?: string | null,"updated_at"?: string,"username"?: string
                  }
                  Relationships: [
                    
                  ]
                },"payment_details": {
                  Row: {
                    "note": string | null,"payment_id": string,"receipt_path": string | null,"void_reason": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "note"?: string | null,"payment_id": string,"receipt_path"?: string | null,"void_reason"?: string | null
                  }
                  Update: {
                    "note"?: string | null,"payment_id"?: string,"receipt_path"?: string | null,"void_reason"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_details_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: true
      referencedRelation: "obligation_status"
      referencedColumns: ["payment_id"]
    },{
      foreignKeyName: "payment_details_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: true
      referencedRelation: "payments"
      referencedColumns: ["id"]
    }
                  ]
                },"payment_recipient": {
                  Row: {
                    "account_name": string | null,"account_number": string | null,"bank_name": string | null,"id": boolean,"occupant_id": string | null,"qr_path": string | null,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "account_name"?: string | null,"account_number"?: string | null,"bank_name"?: string | null,"id"?: boolean,"occupant_id"?: string | null,"qr_path"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "account_name"?: string | null,"account_number"?: string | null,"bank_name"?: string | null,"id"?: boolean,"occupant_id"?: string | null,"qr_path"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_recipient_occupant_id_fkey"
      columns: ["occupant_id"]
isOneToOne: false
      referencedRelation: "occupants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_recipient_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "occupants"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "amount_sen": number,"id": string,"method": string,"obligation_id": string,"submitted_at": string,"submitted_by": string,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_sen": number,"id"?: string,"method": string,"obligation_id": string,"submitted_at"?: string,"submitted_by": string,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "amount_sen"?: number,"id"?: string,"method"?: string,"obligation_id"?: string,"submitted_at"?: string,"submitted_by"?: string,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_obligation_id_fkey"
      columns: ["obligation_id"]
isOneToOne: false
      referencedRelation: "obligation_status"
      referencedColumns: ["obligation_id"]
    },{
      foreignKeyName: "payments_obligation_id_fkey"
      columns: ["obligation_id"]
isOneToOne: false
      referencedRelation: "obligations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_submitted_by_fkey"
      columns: ["submitted_by"]
isOneToOne: false
      referencedRelation: "occupants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_voided_by_fkey"
      columns: ["voided_by"]
isOneToOne: false
      referencedRelation: "occupants"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "bill_summary": {
                  Row: {
                    "bill_id": string | null,"billed_on": string | null,"billing_month": string | null,"category_code": string | null,"collected_sen": number | null,"due_date": string | null,"is_pending": boolean | null,"locked_at": string | null,"obligation_count": number | null,"occupant_count": number | null,"outstanding_sen": number | null,"overdue_count": number | null,"paid_count": number | null,"share_sen": number | null,"statement_path": string | null,"surplus_sen": number | null,"total_sen": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "bills_category_code_fkey"
      columns: ["category_code"]
isOneToOne: false
      referencedRelation: "bill_categories"
      referencedColumns: ["code"]
    }
                  ]
                },"obligation_status": {
                  Row: {
                    "amount_sen": number | null,"bill_id": string | null,"billing_month": string | null,"category_code": string | null,"due_date": string | null,"method": string | null,"obligation_id": string | null,"occupant_id": string | null,"paid_late": boolean | null,"payment_id": string | null,"status": string | null,"submitted_at": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "bills_category_code_fkey"
      columns: ["category_code"]
isOneToOne: false
      referencedRelation: "bill_categories"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "obligations_bill_id_fkey"
      columns: ["bill_id"]
isOneToOne: false
      referencedRelation: "bill_summary"
      referencedColumns: ["bill_id"]
    },{
      foreignKeyName: "obligations_bill_id_fkey"
      columns: ["bill_id"]
isOneToOne: false
      referencedRelation: "bills"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "obligations_occupant_id_fkey"
      columns: ["occupant_id"]
isOneToOne: false
      referencedRelation: "occupants"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "admin_record_payment":
{ Args: { "p_note": string,"p_obligation_id": string,"p_receipt_path"?: string }; Returns: string
                           },
"create_bill_now":
{ Args: { "p_billing_month"?: string,"p_category_code": string }; Returns: string
                           },
"is_active_occupant":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"mark_notifications_read":
{ Args: { "p_ids": (string)[] }; Returns: number
                           },
"reset_payment":
{ Args: { "p_payment_id": string,"p_reason": string }; Returns: undefined
                           },
"set_bill_amount":
{ Args: { "p_bill_id": string,"p_due_date"?: string,"p_statement_path"?: string,"p_total_sen": number }; Returns: undefined
                           },
"set_bill_due_date":
{ Args: { "p_bill_id": string,"p_due_date": string }; Returns: undefined
                           },
"set_bill_statement":
{ Args: { "p_bill_id": string,"p_statement_path": string }; Returns: undefined
                           },
"set_occupant_active":
{ Args: { "p_id": string,"p_is_active": boolean }; Returns: undefined
                           },
"set_occupant_admin":
{ Args: { "p_id": string,"p_is_admin": boolean }; Returns: undefined
                           },
"set_payment_recipient":
{ Args: { "p_account_name": string,"p_account_number": string,"p_bank_name": string,"p_occupant_id": string,"p_qr_path": string }; Returns: undefined
                           },
"submit_payment":
{ Args: { "p_obligation_id": string,"p_receipt_path": string }; Returns: string
                           },
"svc_create_occupant":
{ Args: { "p_actor_id": string,"p_full_name": string,"p_is_admin": boolean,"p_phone": string,"p_user_id": string,"p_username": string }; Returns: undefined
                           },
"svc_log":
{ Args: { "p_action": string,"p_actor_id": string,"p_entity": string,"p_entity_id": string,"p_reason": string }; Returns: undefined
                           },
"svc_password_changed":
{ Args: { "p_user_id": string }; Returns: undefined
                           },
"svc_password_reset":
{ Args: { "p_actor_id": string,"p_user_id": string }; Returns: undefined
                           },
"update_category":
{ Args: { "p_billing_day": number,"p_code": string,"p_default_amount_sen"?: number,"p_due_day": number }; Returns: undefined
                           },
"update_occupant":
{ Args: { "p_full_name": string,"p_id": string,"p_joined_on": string,"p_left_on": string,"p_phone": string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
