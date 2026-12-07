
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
            "families": {
                  Row: {
                    "created_at": string,"ends_at": string,"host_id": string,"id": string,"invite_code": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"ends_at"?: string,"host_id": string,"id"?: string,"invite_code": string,"name": string
                  }
                  Update: {
                    "created_at"?: string,"ends_at"?: string,"host_id"?: string,"id"?: string,"invite_code"?: string,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "families_host_id_fkey"
      columns: ["host_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"family_visits": {
                  Row: {
                    "family_id": string,"seen_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "family_id": string,"seen_at"?: string,"user_id": string
                  }
                  Update: {
                    "family_id"?: string,"seen_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "family_visits_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "families"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "family_visits_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"godchild_links": {
                  Row: {
                    "catch_status": Database["public"]['Enums']["catch_status"],"created_at": string,"family_id": string,"huli_sent_at": string | null,"huli_sighting": string | null,"inaanak_id": string,"ninong_id": string,"requested_by": string,"status": Database["public"]['Enums']["link_status"],"surrendered_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "catch_status"?: Database["public"]['Enums']["catch_status"],"created_at"?: string,"family_id": string,"huli_sent_at"?: string | null,"huli_sighting"?: string | null,"inaanak_id": string,"ninong_id": string,"requested_by": string,"status"?: Database["public"]['Enums']["link_status"],"surrendered_at"?: string | null
                  }
                  Update: {
                    "catch_status"?: Database["public"]['Enums']["catch_status"],"created_at"?: string,"family_id"?: string,"huli_sent_at"?: string | null,"huli_sighting"?: string | null,"inaanak_id"?: string,"ninong_id"?: string,"requested_by"?: string,"status"?: Database["public"]['Enums']["link_status"],"surrendered_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "godchild_links_family_id_inaanak_id_fkey"
      columns: ["family_id","inaanak_id"]
isOneToOne: false
      referencedRelation: "memberships"
      referencedColumns: ["family_id","user_id"]
    },{
      foreignKeyName: "godchild_links_family_id_ninong_id_fkey"
      columns: ["family_id","ninong_id"]
isOneToOne: false
      referencedRelation: "memberships"
      referencedColumns: ["family_id","user_id"]
    },{
      foreignKeyName: "godchild_links_huli_sighting_fkey"
      columns: ["huli_sighting"]
isOneToOne: false
      referencedRelation: "sightings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "godchild_links_requested_by_fkey"
      columns: ["requested_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"host_sign_in_tries": {
                  Row: {
                    "at": string,"code": string
                  }
                  ComputedFields: never
                  Insert: {
                    "at"?: string,"code": string
                  }
                  Update: {
                    "at"?: string,"code"?: string
                  }
                  Relationships: [
                    
                  ]
                },"memberships": {
                  Row: {
                    "created_at": string,"family_id": string,"is_host": boolean,"nickname": string,"picture_hidden": boolean,"role": Database["public"]['Enums']["member_role"],"roles": (Database["public"]['Enums']["member_role"])[],"status": Database["public"]['Enums']["member_status"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"family_id": string,"is_host"?: boolean,"nickname": string,"picture_hidden"?: boolean,"role"?: never,"roles": (Database["public"]['Enums']["member_role"])[],"status"?: Database["public"]['Enums']["member_status"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"family_id"?: string,"is_host"?: boolean,"nickname"?: string,"picture_hidden"?: boolean,"role"?: never,"roles"?: (Database["public"]['Enums']["member_role"])[],"status"?: Database["public"]['Enums']["member_status"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "memberships_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "families"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "memberships_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"ninong_settings": {
                  Row: {
                    "off_duty": boolean,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "off_duty"?: boolean,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "off_duty"?: boolean,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ninong_settings_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"player_sign_in_tries": {
                  Row: {
                    "at": string,"code": string
                  }
                  ComputedFields: never
                  Insert: {
                    "at"?: string,"code": string
                  }
                  Update: {
                    "at"?: string,"code"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "avatar_kind": string,"avatar_path": string | null,"buddy": string,"created_at": string,"id": string,"santa_hat": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_kind"?: string,"avatar_path"?: string | null,"buddy"?: string,"created_at"?: string,"id": string,"santa_hat"?: boolean
                  }
                  Update: {
                    "avatar_kind"?: string,"avatar_path"?: string | null,"buddy"?: string,"created_at"?: string,"id"?: string,"santa_hat"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"push_outbox": {
                  Row: {
                    "body": string,"created_at": string,"dropped": boolean,"family_id": string,"id": number,"kind": string,"ref_id": string | null,"send_after": string,"sent_at": string | null,"tag": string | null,"title": string,"url": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"dropped"?: boolean,"family_id": string,"id"?: never,"kind": string,"ref_id"?: string | null,"send_after"?: string,"sent_at"?: string | null,"tag"?: string | null,"title": string,"url": string,"user_id": string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"dropped"?: boolean,"family_id"?: string,"id"?: never,"kind"?: string,"ref_id"?: string | null,"send_after"?: string,"sent_at"?: string | null,"tag"?: string | null,"title"?: string,"url"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_outbox_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "families"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "push_outbox_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"push_subscriptions": {
                  Row: {
                    "auth": string,"created_at": string,"endpoint": string,"id": string,"p256dh": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth": string,"created_at"?: string,"endpoint": string,"id"?: string,"p256dh": string,"user_id": string
                  }
                  Update: {
                    "auth"?: string,"created_at"?: string,"endpoint"?: string,"id"?: string,"p256dh"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_subscriptions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"reactions": {
                  Row: {
                    "created_at": string,"kind": string,"sighting_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"kind": string,"sighting_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"kind"?: string,"sighting_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reactions_sighting_id_fkey"
      columns: ["sighting_id"]
isOneToOne: false
      referencedRelation: "sightings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reactions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"reports": {
                  Row: {
                    "created_at": string,"id": string,"reason": string | null,"reporter_id": string,"sighting_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"reason"?: string | null,"reporter_id": string,"sighting_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"reason"?: string | null,"reporter_id"?: string,"sighting_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_sighting_id_fkey"
      columns: ["sighting_id"]
isOneToOne: false
      referencedRelation: "sightings"
      referencedColumns: ["id"]
    }
                  ]
                },"safe_places": {
                  Row: {
                    "id": string,"label": string,"lat": number,"lng": number,"ninong_id": string,"radius_m": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"label": string,"lat": number,"lng": number,"ninong_id": string,"radius_m"?: number
                  }
                  Update: {
                    "id"?: string,"label"?: string,"lat"?: number,"lng"?: number,"ninong_id"?: string,"radius_m"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "safe_places_ninong_id_fkey"
      columns: ["ninong_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"sighting_checks": {
                  Row: {
                    "created_at": string,"id": number,"spotter_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"spotter_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"spotter_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sighting_checks_spotter_id_fkey"
      columns: ["spotter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"sightings": {
                  Row: {
                    "created_at": string,"family_id": string,"hidden": boolean,"id": string,"ninong_id": string,"note": string | null,"photo_path": string | null,"place_name": string,"spotter_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"family_id": string,"hidden"?: boolean,"id"?: string,"ninong_id": string,"note"?: string | null,"photo_path"?: string | null,"place_name": string,"spotter_id": string
                  }
                  Update: {
                    "created_at"?: string,"family_id"?: string,"hidden"?: boolean,"id"?: string,"ninong_id"?: string,"note"?: string | null,"photo_path"?: string | null,"place_name"?: string,"spotter_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sightings_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "families"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sightings_ninong_id_fkey"
      columns: ["ninong_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sightings_spotter_id_fkey"
      columns: ["spotter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "add_safe_place":
{ Args: { "at_lat": number,"at_lng": number,"place_label": string,"radius"?: number }; Returns: string
                           },
"answer_challenge":
{ Args: { "accept": boolean,"fid": string,"inaanaks"?: (string)[] }; Returns: undefined
                           },
"can_see_picture":
{ Args: { "other": string }; Returns: boolean
                           },
"create_family":
{ Args: { "family_name": string,"my_nickname": string,"my_roles": (Database["public"]['Enums']["member_role"])[] }; Returns: string
                           },
"dismiss_reports":
{ Args: { "sid": string }; Returns: undefined
                           },
"distance_m":
{ Args: { "lat1": number,"lat2": number,"lng1": number,"lng2": number }; Returns: number
                           },
"family_preview":
{ Args: { "code": string }; Returns: {
              "family_id": string,"host_nickname": string,"name": string,"players": number
            }[]
                           },
"hide_sighting":
{ Args: { "sid": string }; Returns: undefined
                           },
"host_sign_in_name":
{ Args: { "code": string }; Returns: string
                           },
"is_host":
{ Args: { "fid": string }; Returns: boolean
                           },
"is_member":
{ Args: { "fid": string }; Returns: boolean
                           },
"join_family":
{ Args: { "code": string,"my_nickname": string,"my_roles": (Database["public"]['Enums']["member_role"])[] }; Returns: string
                           },
"leave_family":
{ Args: { "fid": string }; Returns: undefined
                           },
"mark_family_seen":
{ Args: { "fid": string }; Returns: undefined
                           },
"my_families":
{ Args: Record<PropertyKey, never>; Returns: {
              "family_id": string,"family_name": string,"is_host": boolean,"join_requests": number,"joined_at": string,"kid_names": (string)[],"new_sightings": number,"nickname": string,"ninong_count": number,"role": Database["public"]['Enums']["member_role"],"roles": (Database["public"]['Enums']["member_role"])[],"status": Database["public"]['Enums']["member_status"]
            }[]
                           },
"my_membership":
{ Args: { "fid": string }; Returns: {
              "family_id": string,"family_name": string,"host_nickname": string,"is_host": boolean,"nickname": string,"role": Database["public"]['Enums']["member_role"],"roles": (Database["public"]['Enums']["member_role"])[],"status": Database["public"]['Enums']["member_status"]
            }[]
                           },
"new_invite_code":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"normalize_roles":
{ Args: { "rs": (Database["public"]['Enums']["member_role"])[] }; Returns: (Database["public"]['Enums']["member_role"])[]
                           },
"player_sign_in_names":
{ Args: { "code": string,"nick": string }; Returns: (string)[]
                           },
"post_sighting":
{ Args: { "fid": string,"ninong": string,"note_text"?: string,"place": string,"spotter_lat"?: number,"spotter_lng"?: number }; Returns: string
                           },
"push_call":
{ Args: { "payload": Json }; Returns: undefined
                           },
"push_take_due":
{ Args: { "at"?: string }; Returns: {
              "body": string,"family_id": string,"id": number,"kind": string,"tag": string,"title": string,"url": string,"user_id": string
            }[]
                           },
"regenerate_invite_code":
{ Args: { "fid": string }; Returns: string
                           },
"remove_member":
{ Args: { "fid": string,"member": string }; Returns: undefined
                           },
"remove_member_picture":
{ Args: { "fid": string,"member": string }; Returns: undefined
                           },
"remove_safe_place":
{ Args: { "pid": string }; Returns: undefined
                           },
"request_ninong":
{ Args: { "fid": string,"inaanak"?: string,"ninong": string }; Returns: undefined
                           },
"restore_member_picture":
{ Args: { "fid": string,"member": string }; Returns: undefined
                           },
"review_member":
{ Args: { "approve": boolean,"fid": string,"member": string }; Returns: undefined
                           },
"save_push_subscription":
{ Args: { "sub_auth": string,"sub_endpoint": string,"sub_p256dh": string }; Returns: undefined
                           },
"send_huli":
{ Args: { "fid": string,"ninong": string }; Returns: undefined
                           },
"set_off_duty":
{ Args: { "is_off": boolean }; Returns: undefined
                           },
"set_sighting_photo":
{ Args: { "path": string,"sid": string }; Returns: undefined
                           },
"shares_family":
{ Args: { "other": string }; Returns: boolean
                           },
"surrender":
{ Args: { "fid": string,"inaanaks"?: (string)[] }; Returns: number
                           },
"update_my_nickname":
{ Args: { "fid": string,"nick": string }; Returns: undefined
                           },
"update_my_roles":
{ Args: { "fid": string,"my_roles": (Database["public"]['Enums']["member_role"])[],"nick": string }; Returns: undefined
                           }
          }
          Enums: {
            "catch_status": "looking"|"huli_sent"|"surrendered","link_status": "requested"|"accepted"|"declined","member_role": "inaanak"|"relative"|"ninong"|"friend","member_status": "pending"|"approved"|"declined"|"removed"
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
            "catch_status": ["looking", "huli_sent", "surrendered"],"link_status": ["requested", "accepted", "declined"],"member_role": ["inaanak", "relative", "ninong", "friend"],"member_status": ["pending", "approved", "declined", "removed"]
          }
        }
} as const
