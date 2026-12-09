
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
            "cities": {
                  Row: {
                    "center_lat": number,"center_lng": number,"id": string,"name": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "center_lat": number,"center_lng": number,"id"?: string,"name": string,"slug": string
                  }
                  Update: {
                    "center_lat"?: number,"center_lng"?: number,"id"?: string,"name"?: string,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"place_reports": {
                  Row: {
                    "comment": string | null,"created_at": string,"id": string,"place_id": string,"reason": Database["public"]['Enums']["report_reason"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "comment"?: string | null,"created_at"?: string,"id"?: string,"place_id": string,"reason": Database["public"]['Enums']["report_reason"],"user_id": string
                  }
                  Update: {
                    "comment"?: string | null,"created_at"?: string,"id"?: string,"place_id"?: string,"reason"?: Database["public"]['Enums']["report_reason"],"user_id"?: string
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
                },"places": {
                  Row: {
                    "address": string | null,"category_group": Database["public"]['Enums']["category_group"],"city_id": string,"id": string,"is_active": boolean,"lat": number,"lng": number,"name": string,"opening_hours": string | null,"osm_category": string,"osm_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"category_group": Database["public"]['Enums']["category_group"],"city_id": string,"id"?: string,"is_active"?: boolean,"lat": number,"lng": number,"name": string,"opening_hours"?: string | null,"osm_category": string,"osm_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"category_group"?: Database["public"]['Enums']["category_group"],"city_id"?: string,"id"?: string,"is_active"?: boolean,"lat"?: number,"lng"?: number,"name"?: string,"opening_hours"?: string | null,"osm_category"?: string,"osm_id"?: string | null,"updated_at"?: string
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
                },"profiles": {
                  Row: {
                    "created_at": string,"display_name": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_name": string,"id": string
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string,"id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"route_stops": {
                  Row: {
                    "id": string,"note": string | null,"place_id": string,"position": number,"route_id": string,"stay_minutes": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"note"?: string | null,"place_id": string,"position": number,"route_id": string,"stay_minutes": number
                  }
                  Update: {
                    "id"?: string,"note"?: string | null,"place_id"?: string,"position"?: number,"route_id"?: string,"stay_minutes"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "route_stops_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "route_stops_route_id_fkey"
      columns: ["route_id"]
isOneToOne: false
      referencedRelation: "route_stats"
      referencedColumns: ["route_id"]
    },{
      foreignKeyName: "route_stops_route_id_fkey"
      columns: ["route_id"]
isOneToOne: false
      referencedRelation: "routes"
      referencedColumns: ["id"]
    }
                  ]
                },"routes": {
                  Row: {
                    "author_id": string,"city_id": string,"created_at": string,"description": string | null,"id": string,"published_at": string | null,"slug": string,"status": Database["public"]['Enums']["route_status"],"title": string,"updated_at": string,"walk_minutes_total": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"city_id": string,"created_at"?: string,"description"?: string | null,"id"?: string,"published_at"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["route_status"],"title": string,"updated_at"?: string,"walk_minutes_total"?: number | null
                  }
                  Update: {
                    "author_id"?: string,"city_id"?: string,"created_at"?: string,"description"?: string | null,"id"?: string,"published_at"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["route_status"],"title"?: string,"updated_at"?: string,"walk_minutes_total"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "routes_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "routes_city_id_fkey"
      columns: ["city_id"]
isOneToOne: false
      referencedRelation: "cities"
      referencedColumns: ["id"]
    }
                  ]
                },"stop_completions": {
                  Row: {
                    "completed_at": string,"rating": number | null,"stop_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string,"rating"?: number | null,"stop_id": string,"user_id": string
                  }
                  Update: {
                    "completed_at"?: string,"rating"?: number | null,"stop_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "stop_completions_stop_id_fkey"
      columns: ["stop_id"]
isOneToOne: false
      referencedRelation: "route_stops"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stop_completions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "place_report_counts": {
                  Row: {
                    "place_id": string,"reports_count": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "place_reports_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    }
                  ]
                },"route_stats": {
                  Row: {
                    "city_id": string,"completions_count": number | null,"created_at": string,"description": string | null,"primary_type": Database["public"]['Enums']["category_group"] | null,"published_at": string | null,"rating_avg": number | null,"rating_count": number | null,"route_id": string,"slug": string,"status": Database["public"]['Enums']["route_status"],"stay_minutes_total": number | null,"stops_count": number | null,"title": string,"walk_minutes_total": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "routes_city_id_fkey"
      columns: ["city_id"]
isOneToOne: false
      referencedRelation: "cities"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            [_ in never]: never
          }
          Enums: {
            "category_group": "green"|"food"|"culture"|"sport"|"viewpoint"|"heritage"|"other","report_reason": "closed"|"moved"|"wrong_info"|"other","route_status": "draft"|"published"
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
            "category_group": ["green", "food", "culture", "sport", "viewpoint", "heritage", "other"],"report_reason": ["closed", "moved", "wrong_info", "other"],"route_status": ["draft", "published"]
          }
        }
} as const
