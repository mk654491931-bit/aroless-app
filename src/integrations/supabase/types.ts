export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.15";
  };
  public: {
    Tables: {
      affiliate_commissions: {
        Row: {
          affiliate_id: string;
          commission_cents: number;
          commission_rate_pct: number;
          created_at: string;
          gross_amount_cents: number;
          id: string;
          paid_at: string | null;
          paid_method: string | null;
          payout_ref: string | null;
          referred_user_id: string | null;
          reversed_at: string | null;
          reversed_reason: string | null;
          status: string;
          subscription_id: string | null;
          tier: string | null;
          transaction_id: string | null;
        };
        Insert: {
          affiliate_id: string;
          commission_cents?: number;
          commission_rate_pct?: number;
          created_at?: string;
          gross_amount_cents?: number;
          id?: string;
          paid_at?: string | null;
          paid_method?: string | null;
          payout_ref?: string | null;
          referred_user_id?: string | null;
          reversed_at?: string | null;
          reversed_reason?: string | null;
          status?: string;
          subscription_id?: string | null;
          tier?: string | null;
          transaction_id?: string | null;
        };
        Update: {
          affiliate_id?: string;
          commission_cents?: number;
          commission_rate_pct?: number;
          created_at?: string;
          gross_amount_cents?: number;
          id?: string;
          paid_at?: string | null;
          paid_method?: string | null;
          payout_ref?: string | null;
          referred_user_id?: string | null;
          reversed_at?: string | null;
          reversed_reason?: string | null;
          status?: string;
          subscription_id?: string | null;
          tier?: string | null;
          transaction_id?: string | null;
        };
        Relationships: [];
      };
      affiliates: {
        Row: {
          // 20261014000000_affiliate_program_v2.sql — başvuru detayları,
          // şart kabulü ve yapılandırılmış ödeme bilgisi.
          audience: string | null;
          channels: string | null;
          commission_rate_pct: number;
          created_at: string;
          payout_account_holder: string | null;
          payout_iban: string | null;
          payout_method: string | null;
          payout_note: string | null;
          payout_tax_id: string | null;
          payout_wise_email: string | null;
          social_handle: string | null;
          status: string;
          terms_accepted_at: string | null;
          updated_at: string;
          user_id: string;
          verified_at: string | null;
          verified_by: string | null;
        };
        Insert: {
          audience?: string | null;
          channels?: string | null;
          commission_rate_pct?: number;
          created_at?: string;
          payout_account_holder?: string | null;
          payout_iban?: string | null;
          payout_method?: string | null;
          payout_note?: string | null;
          payout_tax_id?: string | null;
          payout_wise_email?: string | null;
          social_handle?: string | null;
          status?: string;
          terms_accepted_at?: string | null;
          updated_at?: string;
          user_id: string;
          verified_at?: string | null;
          verified_by?: string | null;
        };
        Update: {
          audience?: string | null;
          channels?: string | null;
          commission_rate_pct?: number;
          created_at?: string;
          payout_account_holder?: string | null;
          payout_iban?: string | null;
          payout_method?: string | null;
          payout_note?: string | null;
          payout_tax_id?: string | null;
          payout_wise_email?: string | null;
          social_handle?: string | null;
          status?: string;
          terms_accepted_at?: string | null;
          updated_at?: string;
          user_id?: string;
          verified_at?: string | null;
          verified_by?: string | null;
        };
        Relationships: [];
      };
      ai_cache: {
        Row: {
          cache_key: string;
          created_at: string;
          expires_at: string;
          id: string;
          payload: Json;
          scope: string;
        };
        Insert: {
          cache_key: string;
          created_at?: string;
          expires_at?: string;
          id?: string;
          payload?: Json;
          scope?: string;
        };
        Update: {
          cache_key?: string;
          created_at?: string;
          expires_at?: string;
          id?: string;
          payload?: Json;
          scope?: string;
        };
        Relationships: [];
      };
      analysis_history: {
        Row: {
          created_at: string;
          id: string;
          results: Json;
          search_query: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          results?: Json;
          search_query: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          results?: Json;
          search_query?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      api_rate_limits: {
        Row: {
          bucket: string;
          count: number;
          created_at: string;
          id: string;
          window_start: string;
        };
        Insert: {
          bucket: string;
          count?: number;
          created_at?: string;
          id?: string;
          window_start: string;
        };
        Update: {
          bucket?: string;
          count?: number;
          created_at?: string;
          id?: string;
          window_start?: string;
        };
        Relationships: [];
      };
      calculator_leads: {
        Row: {
          calculator: string;
          created_at: string;
          email: string;
          id: string;
          inputs: Json;
          locale: string;
          result: Json;
          source_path: string | null;
          updated_at: string;
        };
        Insert: {
          calculator: string;
          created_at?: string;
          email: string;
          id?: string;
          inputs?: Json;
          locale?: string;
          result?: Json;
          source_path?: string | null;
          updated_at?: string;
        };
        Update: {
          calculator?: string;
          created_at?: string;
          email?: string;
          id?: string;
          inputs?: Json;
          locale?: string;
          result?: Json;
          source_path?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      creative_assets: {
        Row: {
          created_at: string;
          id: string;
          language: string;
          payload: Json;
          platform: string;
          product_name: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          language?: string;
          payload?: Json;
          platform?: string;
          product_name: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          language?: string;
          payload?: Json;
          platform?: string;
          product_name?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      credit_usage_log: {
        Row: {
          created_at: string;
          credits: number;
          duration_ms: number | null;
          id: string;
          meta: Json;
          model: string | null;
          success: boolean;
          tool: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          credits?: number;
          duration_ms?: number | null;
          id?: string;
          meta?: Json;
          model?: string | null;
          success?: boolean;
          tool: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          credits?: number;
          duration_ms?: number | null;
          id?: string;
          meta?: Json;
          model?: string | null;
          success?: boolean;
          tool?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      device_fingerprints: {
        Row: {
          created_at: string;
          email: string | null;
          free_tier_granted: boolean;
          id: string;
          ip_hash: string | null;
          user_id: string | null;
          visitor_id: string;
        };
        Insert: {
          created_at?: string;
          email?: string | null;
          free_tier_granted?: boolean;
          id?: string;
          ip_hash?: string | null;
          user_id?: string | null;
          visitor_id: string;
        };
        Update: {
          created_at?: string;
          email?: string | null;
          free_tier_granted?: boolean;
          id?: string;
          ip_hash?: string | null;
          user_id?: string | null;
          visitor_id?: string;
        };
        Relationships: [];
      };
      email_otps: {
        Row: {
          attempts: number;
          code_hash: string;
          consumed_at: string | null;
          created_at: string;
          email: string;
          expires_at: string;
          id: string;
        };
        Insert: {
          attempts?: number;
          code_hash: string;
          consumed_at?: string | null;
          created_at?: string;
          email: string;
          expires_at: string;
          id?: string;
        };
        Update: {
          attempts?: number;
          code_hash?: string;
          consumed_at?: string | null;
          created_at?: string;
          email?: string;
          expires_at?: string;
          id?: string;
        };
        Relationships: [];
      };
      favorites: {
        Row: {
          collection_name: string;
          created_at: string;
          id: string;
          name: string;
          notes: string | null;
          product: Json;
          tags: Json;
          user_id: string;
        };
        Insert: {
          collection_name?: string;
          created_at?: string;
          id?: string;
          name: string;
          notes?: string | null;
          product: Json;
          tags?: Json;
          user_id: string;
        };
        Update: {
          collection_name?: string;
          created_at?: string;
          id?: string;
          name?: string;
          notes?: string | null;
          product?: Json;
          tags?: Json;
          user_id?: string;
        };
        Relationships: [];
      };
      free_credit_audit: {
        Row: {
          created_at: string;
          credits: number;
          email: string | null;
          granted: boolean;
          id: string;
          ip_hash: string | null;
          meta: Json;
          reason: string;
          sim_credits: number;
          source: string;
          user_id: string | null;
          visitor_id: string | null;
        };
        Insert: {
          created_at?: string;
          credits?: number;
          email?: string | null;
          granted: boolean;
          id?: string;
          ip_hash?: string | null;
          meta?: Json;
          reason?: string;
          sim_credits?: number;
          source?: string;
          user_id?: string | null;
          visitor_id?: string | null;
        };
        Update: {
          created_at?: string;
          credits?: number;
          email?: string | null;
          granted?: boolean;
          id?: string;
          ip_hash?: string | null;
          meta?: Json;
          reason?: string;
          sim_credits?: number;
          source?: string;
          user_id?: string | null;
          visitor_id?: string | null;
        };
        Relationships: [];
      };
      notification_preferences: {
        Row: {
          created_at: string;
          id: string;
          low_credit: boolean;
          marketing: boolean;
          payment_success: boolean;
          trend_alert: boolean;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          low_credit?: boolean;
          marketing?: boolean;
          payment_success?: boolean;
          trend_alert?: boolean;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          low_credit?: boolean;
          marketing?: boolean;
          payment_success?: boolean;
          trend_alert?: boolean;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          body: string | null;
          created_at: string;
          data: Json;
          id: string;
          read: boolean;
          title: string;
          type: string;
          user_id: string;
        };
        Insert: {
          body?: string | null;
          created_at?: string;
          data?: Json;
          id?: string;
          read?: boolean;
          title: string;
          type: string;
          user_id: string;
        };
        Update: {
          body?: string | null;
          created_at?: string;
          data?: Json;
          id?: string;
          read?: boolean;
          title?: string;
          type?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      products: {
        Row: {
          category: string | null;
          competition_level: string | null;
          cost_price: number;
          created_at: string;
          health_score: number;
          id: string;
          profit_margin: number | null;
          sellability_verdict: string | null;
          selling_price: number;
          status_message: string | null;
          target_country: string;
          title: string;
          trend_score: number;
          updated_at: string;
          user_id: string;
          viral_probability_90d: number;
        };
        Insert: {
          category?: string | null;
          competition_level?: string | null;
          cost_price: number;
          created_at?: string;
          health_score?: number;
          id?: string;
          profit_margin?: number | null;
          sellability_verdict?: string | null;
          selling_price: number;
          status_message?: string | null;
          target_country?: string;
          title: string;
          trend_score?: number;
          updated_at?: string;
          user_id: string;
          viral_probability_90d?: number;
        };
        Update: {
          category?: string | null;
          competition_level?: string | null;
          cost_price?: number;
          created_at?: string;
          health_score?: number;
          id?: string;
          profit_margin?: number | null;
          sellability_verdict?: string | null;
          selling_price?: number;
          status_message?: string | null;
          target_country?: string;
          title?: string;
          trend_score?: number;
          updated_at?: string;
          user_id?: string;
          viral_probability_90d?: number;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          credits: number;
          credits_reset_at: string | null;
          credits_spent: number;
          currency: string;
          current_period_end: string | null;
          current_period_start: string | null;
          email: string | null;
          finder_credits: number;
          id: string;
          language: string;
          lemon_customer_id: string | null;
          lemon_subscription_id: string | null;
          next_billed_at: string | null;
          notifications_enabled: boolean;
          onboarding_completed: boolean;
          paddle_customer_id: string | null;
          paddle_price_id: string | null;
          paddle_subscription_id: string | null;
          promo_code: string | null;
          public_id: string | null;
          referral_code: string | null;
          referred_by: string | null;
          sim_credits: number;
          subscription_status: string;
          subscription_tier: string;
          updated_at: string;
          welcome_credits_granted_at: string | null;
        };
        Insert: {
          created_at?: string;
          credits?: number;
          credits_reset_at?: string | null;
          credits_spent?: number;
          currency?: string;
          current_period_end?: string | null;
          current_period_start?: string | null;
          email?: string | null;
          finder_credits?: number;
          id: string;
          language?: string;
          lemon_customer_id?: string | null;
          lemon_subscription_id?: string | null;
          next_billed_at?: string | null;
          notifications_enabled?: boolean;
          onboarding_completed?: boolean;
          paddle_customer_id?: string | null;
          paddle_price_id?: string | null;
          paddle_subscription_id?: string | null;
          promo_code?: string | null;
          public_id?: string | null;
          referral_code?: string | null;
          referred_by?: string | null;
          sim_credits?: number;
          subscription_status?: string;
          subscription_tier?: string;
          updated_at?: string;
          welcome_credits_granted_at?: string | null;
        };
        Update: {
          created_at?: string;
          credits?: number;
          credits_reset_at?: string | null;
          credits_spent?: number;
          currency?: string;
          current_period_end?: string | null;
          current_period_start?: string | null;
          email?: string | null;
          finder_credits?: number;
          id?: string;
          language?: string;
          lemon_customer_id?: string | null;
          lemon_subscription_id?: string | null;
          next_billed_at?: string | null;
          notifications_enabled?: boolean;
          onboarding_completed?: boolean;
          paddle_customer_id?: string | null;
          paddle_price_id?: string | null;
          paddle_subscription_id?: string | null;
          promo_code?: string | null;
          public_id?: string | null;
          referral_code?: string | null;
          referred_by?: string | null;
          sim_credits?: number;
          subscription_status?: string;
          subscription_tier?: string;
          updated_at?: string;
          welcome_credits_granted_at?: string | null;
        };
        Relationships: [];
      };
      promo_codes: {
        Row: {
          active: boolean;
          affiliate_id: string | null;
          code: string;
          created_at: string;
          created_by: string | null;
          discount_pct: number;
          expires_at: string | null;
          id: string;
          max_redemptions: number | null;
          times_redeemed: number;
          updated_at: string;
        };
        Insert: {
          active?: boolean;
          affiliate_id?: string | null;
          code: string;
          created_at?: string;
          created_by?: string | null;
          discount_pct?: number;
          expires_at?: string | null;
          id?: string;
          max_redemptions?: number | null;
          times_redeemed?: number;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          affiliate_id?: string | null;
          code?: string;
          created_at?: string;
          created_by?: string | null;
          discount_pct?: number;
          expires_at?: string | null;
          id?: string;
          max_redemptions?: number | null;
          times_redeemed?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      promo_redemptions: {
        Row: {
          amount_cents: number;
          code: string;
          created_at: string;
          email: string | null;
          id: string;
          promo_code_id: string | null;
          purchased_at: string | null;
          purchased_tier: string | null;
          signed_up_at: string;
          user_id: string;
        };
        Insert: {
          amount_cents?: number;
          code: string;
          created_at?: string;
          email?: string | null;
          id?: string;
          promo_code_id?: string | null;
          purchased_at?: string | null;
          purchased_tier?: string | null;
          signed_up_at?: string;
          user_id: string;
        };
        Update: {
          amount_cents?: number;
          code?: string;
          created_at?: string;
          email?: string | null;
          id?: string;
          promo_code_id?: string | null;
          purchased_at?: string | null;
          purchased_tier?: string | null;
          signed_up_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "promo_redemptions_promo_code_id_fkey";
            columns: ["promo_code_id"];
            isOneToOne: false;
            referencedRelation: "promo_codes";
            referencedColumns: ["id"];
          },
        ];
      };
      radar_items: {
        Row: {
          category: string;
          country: string;
          created_at: string;
          day: string;
          est_margin_pct: number;
          id: string;
          momentum: number;
          niche: string;
          payload: Json;
          platform: string;
          price_max: number;
          price_min: number;
          reason: string | null;
          title: string;
          winner_score: number;
        };
        Insert: {
          category?: string;
          country?: string;
          created_at?: string;
          day?: string;
          est_margin_pct?: number;
          id?: string;
          momentum?: number;
          niche?: string;
          payload?: Json;
          platform?: string;
          price_max?: number;
          price_min?: number;
          reason?: string | null;
          title: string;
          winner_score?: number;
        };
        Update: {
          category?: string;
          country?: string;
          created_at?: string;
          day?: string;
          est_margin_pct?: number;
          id?: string;
          momentum?: number;
          niche?: string;
          payload?: Json;
          platform?: string;
          price_max?: number;
          price_min?: number;
          reason?: string | null;
          title?: string;
          winner_score?: number;
        };
        Relationships: [];
      };
      referral_events: {
        Row: {
          code: string;
          created_at: string;
          id: string;
          referred_credits: number;
          referred_user_id: string;
          referrer_credits: number;
          referrer_id: string;
        };
        Insert: {
          code: string;
          created_at?: string;
          id?: string;
          referred_credits?: number;
          referred_user_id: string;
          referrer_credits?: number;
          referrer_id: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          id?: string;
          referred_credits?: number;
          referred_user_id?: string;
          referrer_credits?: number;
          referrer_id?: string;
        };
        Relationships: [];
      };
      searches: {
        Row: {
          charged_credits: number;
          created_at: string;
          discovery_progress: number;
          discovery_stats: Json | null;
          discovery_status: string;
          discovery_step: string;
          error: string | null;
          id: string;
          params: Json;
          query: string;
          result: Json | null;
          status: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          charged_credits?: number;
          created_at?: string;
          discovery_progress?: number;
          discovery_stats?: Json | null;
          discovery_status?: string;
          discovery_step?: string;
          error?: string | null;
          id?: string;
          params?: Json;
          query?: string;
          result?: Json | null;
          status?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          charged_credits?: number;
          created_at?: string;
          discovery_progress?: number;
          discovery_stats?: Json | null;
          discovery_status?: string;
          discovery_step?: string;
          error?: string | null;
          id?: string;
          params?: Json;
          query?: string;
          result?: Json | null;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      roi_entries: {
        Row: {
          ad_spend: number;
          cost_price: number;
          country: string;
          created_at: string;
          currency: string;
          expected_margin_pct: number | null;
          id: string;
          notes: string | null;
          orders: number;
          other_cost: number;
          platform: string;
          product_name: string;
          refunds: number;
          sell_price: number;
          shipping_cost: number;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          ad_spend?: number;
          cost_price?: number;
          country?: string;
          created_at?: string;
          currency?: string;
          expected_margin_pct?: number | null;
          id?: string;
          notes?: string | null;
          orders?: number;
          other_cost?: number;
          platform?: string;
          product_name: string;
          refunds?: number;
          sell_price?: number;
          shipping_cost?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          ad_spend?: number;
          cost_price?: number;
          country?: string;
          created_at?: string;
          currency?: string;
          expected_margin_pct?: number | null;
          id?: string;
          notes?: string | null;
          orders?: number;
          other_cost?: number;
          platform?: string;
          product_name?: string;
          refunds?: number;
          sell_price?: number;
          shipping_cost?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      scraped_platform_trends: {
        Row: {
          ai_analysis: Json | null;
          ai_demand_score: number | null;
          category: string;
          created_at: string;
          first_detected_at: string;
          id: string;
          metrics: Json;
          raw_payload: Json;
          region: string;
          scraped_at: string;
          source: string;
          trend_name: string;
          updated_at: string;
        };
        Insert: {
          ai_analysis?: Json | null;
          ai_demand_score?: number | null;
          category?: string;
          created_at?: string;
          first_detected_at?: string;
          id?: string;
          metrics?: Json;
          raw_payload?: Json;
          region?: string;
          scraped_at?: string;
          source: string;
          trend_name: string;
          updated_at?: string;
        };
        Update: {
          ai_analysis?: Json | null;
          ai_demand_score?: number | null;
          category?: string;
          created_at?: string;
          first_detected_at?: string;
          id?: string;
          metrics?: Json;
          raw_payload?: Json;
          region?: string;
          scraped_at?: string;
          source?: string;
          trend_name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      sim_runs: {
        Row: {
          badges: Json;
          created_at: string;
          days: number;
          final_capital: number;
          id: string;
          net_profit: number;
          orders: number;
          platform: string;
          roi_pct: number;
          starting_capital: number;
          store_name: string;
          store_rating: number;
          user_id: string;
        };
        Insert: {
          badges?: Json;
          created_at?: string;
          days?: number;
          final_capital?: number;
          id?: string;
          net_profit?: number;
          orders?: number;
          platform: string;
          roi_pct?: number;
          starting_capital: number;
          store_name: string;
          store_rating?: number;
          user_id: string;
        };
        Update: {
          badges?: Json;
          created_at?: string;
          days?: number;
          final_capital?: number;
          id?: string;
          net_profit?: number;
          orders?: number;
          platform?: string;
          roi_pct?: number;
          starting_capital?: number;
          store_name?: string;
          store_rating?: number;
          user_id?: string;
        };
        Relationships: [];
      };
      store_audits: {
        Row: {
          created_at: string;
          health_score: number;
          id: string;
          report: Json;
          url: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          health_score?: number;
          id?: string;
          report?: Json;
          url: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          health_score?: number;
          id?: string;
          report?: Json;
          url?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      suppliers: {
        Row: {
          created_at: string;
          delivery_days: number;
          id: string;
          moq: number;
          platform: string;
          price: number;
          product_id: string;
          rating: number | null;
          trust_score: number | null;
        };
        Insert: {
          created_at?: string;
          delivery_days: number;
          id?: string;
          moq: number;
          platform: string;
          price: number;
          product_id: string;
          rating?: number | null;
          trust_score?: number | null;
        };
        Update: {
          created_at?: string;
          delivery_days?: number;
          id?: string;
          moq?: number;
          platform?: string;
          price?: number;
          product_id?: string;
          rating?: number | null;
          trust_score?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "suppliers_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      support_tickets: {
        Row: {
          admin_note: string | null;
          category: string;
          created_at: string;
          email: string | null;
          id: string;
          message: string;
          status: string;
          subject: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          admin_note?: string | null;
          category?: string;
          created_at?: string;
          email?: string | null;
          id?: string;
          message: string;
          status?: string;
          subject: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          admin_note?: string | null;
          category?: string;
          created_at?: string;
          email?: string | null;
          id?: string;
          message?: string;
          status?: string;
          subject?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      transactions: {
        Row: {
          amount_cents: number;
          created_at: string;
          currency: string;
          email: string | null;
          external_id: string | null;
          id: string;
          payment_method: string | null;
          provider: string;
          provider_event: string | null;
          tier: string | null;
          user_id: string | null;
        };
        Insert: {
          amount_cents?: number;
          created_at?: string;
          currency?: string;
          email?: string | null;
          external_id?: string | null;
          id?: string;
          payment_method?: string | null;
          provider?: string;
          provider_event?: string | null;
          tier?: string | null;
          user_id?: string | null;
        };
        Update: {
          amount_cents?: number;
          created_at?: string;
          currency?: string;
          email?: string | null;
          external_id?: string | null;
          id?: string;
          payment_method?: string | null;
          provider?: string;
          provider_event?: string | null;
          tier?: string | null;
          user_id?: string | null;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      viral_ads: {
        Row: {
          country: string;
          created_at: string;
          cta_text: string | null;
          hook_script: string | null;
          id: string;
          likes: number;
          niche: string;
          platform: string;
          title: string;
          video_url: string | null;
          views: number;
        };
        Insert: {
          country: string;
          created_at?: string;
          cta_text?: string | null;
          hook_script?: string | null;
          id?: string;
          likes?: number;
          niche: string;
          platform: string;
          title: string;
          video_url?: string | null;
          views?: number;
        };
        Update: {
          country?: string;
          created_at?: string;
          cta_text?: string | null;
          hook_script?: string | null;
          id?: string;
          likes?: number;
          niche?: string;
          platform?: string;
          title?: string;
          video_url?: string | null;
          views?: number;
        };
        Relationships: [];
      };
      tool_usage_daily: {
        Row: {
          day: string;
          tool_id: string;
          runs: number;
          reports: number;
          next_steps: number;
          trackers: number;
          helpful: number;
          not_helpful: number;
          updated_at: string;
        };
        Insert: {
          day: string;
          tool_id: string;
          runs?: number;
          reports?: number;
          next_steps?: number;
          trackers?: number;
          helpful?: number;
          not_helpful?: number;
          updated_at?: string;
        };
        Update: {
          day?: string;
          tool_id?: string;
          runs?: number;
          reports?: number;
          next_steps?: number;
          trackers?: number;
          helpful?: number;
          not_helpful?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      admin_mark_affiliate_paid: {
        Args: {
          _admin_id: string;
          _affiliate_id: string;
          _method: string;
          _reference: string;
        };
        Returns: { paid_cents: number; paid_count: number }[];
      };
      admin_reverse_commission: {
        Args: { _admin_id: string; _commission_id: string; _reason: string };
        Returns: string;
      };
      affiliate_payout_summary: {
        Args: never;
        Returns: {
          affiliate_id: string;
          held_cents: number;
          held_count: number;
          last_paid_at: string | null;
          oldest_held_at: string | null;
          oldest_payable_at: string | null;
          paid_cents: number;
          paid_count: number;
          payable_cents: number;
          payable_count: number;
          pending_cents: number;
          pending_count: number;
          reversed_cents: number;
        }[];
      };
      process_paddle_refund: {
        Args: {
          _event_id: string;
          _event_type: string;
          _occurred_at: string;
          _payload: Json;
          _reason: string;
          _transaction_id: string;
        };
        Returns: string;
      };
      // İki aşırı yükleme tek tipe sığdırılır: 4 argümanlı yeni sürüm ve
      // 0 argümanlı eski sürüm. Eski çağrı `{}` gönderir (aşağıya bak).
      apply_for_affiliate: {
        Args: {
          _audience?: string | null;
          _channels?: string | null;
          _social_handle?: string | null;
          _terms_accepted?: boolean;
        };
        Returns: string;
      };
      apply_subscription_credits: {
        Args: {
          _credits: number;
          _customer_id: string;
          _subscription_id: string;
          _tier: string;
          _user_id: string;
        };
        Returns: undefined;
      };
      bump_rate_limit: {
        Args: { _bucket: string; _limit: number; _window_seconds: number };
        Returns: boolean;
      };
      // 20261219120000_tool_usage_daily.sql — araç başına günlük toplu sayaç.
      bump_tool_usage_daily: {
        Args: {
          _day: string;
          _tool_id: string;
          _runs?: number;
          _reports?: number;
          _next_steps?: number;
          _trackers?: number;
          _helpful?: number;
          _not_helpful?: number;
        };
        Returns: undefined;
      };
      // 20261219130000_tool_usage_batch_rpc.sql — tek işlemde toplu sayaç.
      bump_tool_usage_daily_batch: {
        Args: { _day: string; _entries: Json };
        Returns: number;
      };
      increment_profile_credits: {
        Args: { _amount: number; _profile_id: string };
        Returns: undefined;
      };
      // 20260929000000_credit_ledger.sql — tek seferlik iade (ikinci çağrı false).
      refund_credit_once: {
        Args: {
          _amount: number;
          _profile_id: string;
          _reason?: string;
          _ref_key?: string;
        };
        Returns: boolean;
      };
      lock_signup_fingerprint: {
        Args: { lock_key: string };
        Returns: undefined;
      };
      deduct_credit: { Args: never; Returns: number };
      deduct_product_finder_credit: { Args: never; Returns: number };
      deduct_sim_credit: { Args: never; Returns: number };
      gen_public_id: { Args: never; Returns: string };
      gen_referral_code: { Args: never; Returns: string };
      get_sim_leaderboard: {
        Args: never;
        Returns: {
          created_at: string;
          id: string;
          is_me: boolean;
          net_profit: number;
          orders: number;
          platform: string;
          roi_pct: number;
          store_name: string;
          store_rating: number;
        }[];
      };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      is_admin_email: { Args: { _email: string }; Returns: boolean };
      record_affiliate_commission: {
        Args: {
          _affiliate_id: string;
          _amount_cents: number;
          _source: string;
          _subscription_id: string | null;
          _tier: string;
          _transaction_id: string;
          _user_id: string;
        };
        Returns: string;
      };
      set_my_affiliate_payout: {
        Args: {
          _account_holder: string | null;
          _iban: string | null;
          _method: string;
          _tax_id: string | null;
          _wise_email: string | null;
        };
        Returns: string;
      };
      verify_affiliate: {
        Args: {
          _admin_id: string;
          _rate_pct: number | null;
          _status: string;
          _user_id: string;
        };
        Returns: string;
      };
    };
    Enums: {
      app_role: "admin" | "user";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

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
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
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
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const;
