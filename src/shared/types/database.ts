export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  "public": {
    Tables: {
      "profiles": {
      Row: {
        "id": string,"display_name": string,"created_at": string,"role": Database["public"]['Enums']["user_role"]
      }
      ComputedFields: never
      Insert: {
        "id": string,"display_name": string,"created_at"?: string,"role"?: Database["public"]['Enums']["user_role"]
      }
      Update: {
        "id"?: string,"display_name"?: string,"created_at"?: string,"role"?: Database["public"]['Enums']["user_role"]
      }
      Relationships: [
      {
      foreignKeyName: "profiles_id_fkey"
      columns: ["id"]
isOneToOne: false
      referencedRelation: "auth.users"
      referencedColumns: ["id"]
    }
      ]
    },"cities": {
      Row: {
        "id": string,"slug": string,"name": string,"center_lat": number,"center_lng": number
      }
      ComputedFields: never
      Insert: {
        "id"?: string,"slug": string,"name": string,"center_lat": number,"center_lng": number
      }
      Update: {
        "id"?: string,"slug"?: string,"name"?: string,"center_lat"?: number,"center_lng"?: number
      }
      Relationships: [
      
      ]
    },"_localdb_migrations": {
      Row: {
        "name": string,"applied_at": string
      }
      ComputedFields: never
      Insert: {
        "name": string,"applied_at"?: string
      }
      Update: {
        "name"?: string,"applied_at"?: string
      }
      Relationships: [
      
      ]
    },"places": {
      Row: {
        "id": string,"city_id": string,"osm_id": string | null,"name": string,"lat": number,"lng": number,"osm_category": string,"category_group": Database["public"]['Enums']["category_group"],"address": string | null,"opening_hours": string | null,"is_active": boolean,"updated_at": string,"manually_corrected": boolean
      }
      ComputedFields: never
      Insert: {
        "id"?: string,"city_id": string,"osm_id"?: string | null,"name": string,"lat": number,"lng": number,"osm_category": string,"category_group": Database["public"]['Enums']["category_group"],"address"?: string | null,"opening_hours"?: string | null,"is_active"?: boolean,"updated_at"?: string,"manually_corrected"?: boolean
      }
      Update: {
        "id"?: string,"city_id"?: string,"osm_id"?: string | null,"name"?: string,"lat"?: number,"lng"?: number,"osm_category"?: string,"category_group"?: Database["public"]['Enums']["category_group"],"address"?: string | null,"opening_hours"?: string | null,"is_active"?: boolean,"updated_at"?: string,"manually_corrected"?: boolean
      }
      Relationships: [
      {
      foreignKeyName: "places_city_id_fkey"
      columns: ["city_id"]
isOneToOne: false
      referencedRelation: "cities"
      referencedColumns: ["id"]
    }
      ]
    },"routes": {
      Row: {
        "id": string,"city_id": string,"author_id": string,"slug": string,"title": string,"description": string | null,"status": Database["public"]['Enums']["route_status"],"walk_minutes_total": number | null,"published_at": string | null,"created_at": string,"updated_at": string,"mode": Database["public"]['Enums']["route_mode"],"version": number,"is_featured": boolean
      }
      ComputedFields: never
      Insert: {
        "id"?: string,"city_id": string,"author_id": string,"slug": string,"title": string,"description"?: string | null,"status"?: Database["public"]['Enums']["route_status"],"walk_minutes_total"?: number | null,"published_at"?: string | null,"created_at"?: string,"updated_at"?: string,"mode"?: Database["public"]['Enums']["route_mode"],"version"?: number,"is_featured"?: boolean
      }
      Update: {
        "id"?: string,"city_id"?: string,"author_id"?: string,"slug"?: string,"title"?: string,"description"?: string | null,"status"?: Database["public"]['Enums']["route_status"],"walk_minutes_total"?: number | null,"published_at"?: string | null,"created_at"?: string,"updated_at"?: string,"mode"?: Database["public"]['Enums']["route_mode"],"version"?: number,"is_featured"?: boolean
      }
      Relationships: [
      {
      foreignKeyName: "routes_city_id_fkey"
      columns: ["city_id"]
isOneToOne: false
      referencedRelation: "cities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "routes_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
      ]
    },"route_stops": {
      Row: {
        "id": string,"route_id": string,"place_id": string,"position": number,"stay_minutes": number,"note": string | null,"leg_mode": Database["public"]['Enums']["leg_mode"]
      }
      ComputedFields: never
      Insert: {
        "id"?: string,"route_id": string,"place_id": string,"position": number,"stay_minutes": number,"note"?: string | null,"leg_mode"?: Database["public"]['Enums']["leg_mode"]
      }
      Update: {
        "id"?: string,"route_id"?: string,"place_id"?: string,"position"?: number,"stay_minutes"?: number,"note"?: string | null,"leg_mode"?: Database["public"]['Enums']["leg_mode"]
      }
      Relationships: [
      {
      foreignKeyName: "route_stops_route_id_fkey"
      columns: ["route_id"]
isOneToOne: false
      referencedRelation: "routes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "route_stops_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    }
      ]
    },"stop_completions": {
      Row: {
        "user_id": string,"stop_id": string,"completed_at": string
      }
      ComputedFields: never
      Insert: {
        "user_id": string,"stop_id": string,"completed_at"?: string
      }
      Update: {
        "user_id"?: string,"stop_id"?: string,"completed_at"?: string
      }
      Relationships: [
      {
      foreignKeyName: "stop_completions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stop_completions_stop_id_fkey"
      columns: ["stop_id"]
isOneToOne: false
      referencedRelation: "route_stops"
      referencedColumns: ["id"]
    }
      ]
    },"route_events": {
      Row: {
        "id": number,"route_id": string,"user_id": string | null,"event": Database["public"]['Enums']["route_event_kind"],"created_at": string
      }
      ComputedFields: never
      Insert: {
        "id"?: number,"route_id": string,"user_id"?: string | null,"event": Database["public"]['Enums']["route_event_kind"],"created_at"?: string
      }
      Update: {
        "id"?: number,"route_id"?: string,"user_id"?: string | null,"event"?: Database["public"]['Enums']["route_event_kind"],"created_at"?: string
      }
      Relationships: [
      {
      foreignKeyName: "route_events_route_id_fkey"
      columns: ["route_id"]
isOneToOne: false
      referencedRelation: "routes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "route_events_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
      ]
    },"place_reports": {
      Row: {
        "id": string,"place_id": string,"user_id": string,"reason": Database["public"]['Enums']["report_reason"],"comment": string | null,"created_at": string
      }
      ComputedFields: never
      Insert: {
        "id"?: string,"place_id": string,"user_id": string,"reason": Database["public"]['Enums']["report_reason"],"comment"?: string | null,"created_at"?: string
      }
      Update: {
        "id"?: string,"place_id"?: string,"user_id"?: string,"reason"?: Database["public"]['Enums']["report_reason"],"comment"?: string | null,"created_at"?: string
      }
      Relationships: [
      {
      foreignKeyName: "place_reports_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_reports_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
      ]
    },"route_ratings": {
      Row: {
        "route_id": string,"user_id": string,"route_version": number,"rating": number,"would_recommend": boolean | null,"created_at": string
      }
      ComputedFields: never
      Insert: {
        "route_id": string,"user_id": string,"route_version": number,"rating": number,"would_recommend"?: boolean | null,"created_at"?: string
      }
      Update: {
        "route_id"?: string,"user_id"?: string,"route_version"?: number,"rating"?: number,"would_recommend"?: boolean | null,"created_at"?: string
      }
      Relationships: [
      {
      foreignKeyName: "route_ratings_route_id_fkey"
      columns: ["route_id"]
isOneToOne: false
      referencedRelation: "routes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "route_ratings_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
      ]
    }
    }
    Views: {
      "route_public_counts": {
        Row: {
          "route_id": string,"rating_count": number | null,"rating_avg": number | null,"completions_count": number | null,"started_count": number | null
        }
        Relationships: [
        
        ]
      },"route_stats": {
        Row: {
          "route_id": string,"city_id": string,"slug": string,"title": string,"description": string | null,"status": Database["public"]['Enums']["route_status"],"mode": Database["public"]['Enums']["route_mode"],"version": number,"is_featured": boolean,"walk_minutes_total": number | null,"published_at": string | null,"created_at": string,"stops_count": number | null,"stay_minutes_total": number | null,"rating_count": number | null,"rating_avg": number | null,"completions_count": number | null,"started_count": number | null,"primary_type": Database["public"]['Enums']["category_group"] | null
        }
        Relationships: [
        
        ]
      },"place_report_counts": {
        Row: {
          "place_id": string,"reports_count": number | null
        }
        Relationships: [
        
        ]
      }
    }
    Functions: {
      "handle_new_user": {
      Args: Record<never, never>
      Returns: undefined
    },"is_admin": {
      Args: Record<never, never>
      Returns: undefined
    },"can_publish_routes": {
      Args: Record<never, never>
      Returns: undefined
    },"enforce_report_daily_limit": {
      Args: Record<never, never>
      Returns: undefined
    },"set_user_role": {
      Args: { target_user_id: string; new_role: Database["public"]['Enums']["user_role"] }
      Returns: undefined
    },"has_completed_route": {
      Args: { target_route_id: string }
      Returns: undefined
    },"can_rate_route": {
      Args: { target_route_id: string }
      Returns: undefined
    },"admin_profiles": {
      Args: Record<never, never>
      Returns: { id: string; role: Database["public"]['Enums']["user_role"]; email: string }[]
    },"log_route_event": {
      Args: { target_route_id: string; kind: Database["public"]['Enums']["route_event_kind"] }
      Returns: undefined
    },"guard_route_changes": {
      Args: Record<never, never>
      Returns: undefined
    },"replace_route_stops": {
      Args: { target_route_id: string; new_stops: Json; travel_minutes: number }
      Returns: undefined
    }
    }
    Enums: {
      "category_group": "green" | "food" | "culture" | "sport" | "viewpoint" | "heritage" | "other","leg_mode": "walk" | "drive","report_reason": "closed" | "moved" | "wrong_info" | "other","route_event_kind": "started" | "completed" | "shared","route_mode": "walk" | "drive" | "mixed","route_status": "draft" | "hidden" | "published","user_role": "user" | "creator" | "admin"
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

export const Constants = {
  "public": {
    Enums: {
      "category_group": ["green", "food", "culture", "sport", "viewpoint", "heritage", "other"],"leg_mode": ["walk", "drive"],"report_reason": ["closed", "moved", "wrong_info", "other"],"route_event_kind": ["started", "completed", "shared"],"route_mode": ["walk", "drive", "mixed"],"route_status": ["draft", "hidden", "published"],"user_role": ["user", "creator", "admin"]
    }
  }
} as const

