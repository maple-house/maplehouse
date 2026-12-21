ALTER TABLE "distributor_brands" DROP CONSTRAINT "distributor_brands";
--> statement-breakpoint
ALTER TABLE "distributor_rates_dlp" DROP CONSTRAINT "distributor_rates_dlp";
--> statement-breakpoint
ALTER TABLE "distributor_brands" ADD CONSTRAINT "distributor_brands_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "distributor_brands" ADD CONSTRAINT "distributor_brands_distributor_id_fkey" FOREIGN KEY ("distributor_id") REFERENCES "public"."distributors"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "distributor_rates_dlp" ADD CONSTRAINT "distributor_rates_dlp_distributor_id_fkey" FOREIGN KEY ("distributor_id") REFERENCES "public"."distributors"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "distributor_rates_dlp" ADD CONSTRAINT "distributor_rates_dlp_variant_id_product_id_fkey" FOREIGN KEY ("variant_id","product_id") REFERENCES "public"."product_variants"("id","product_id") ON DELETE restrict ON UPDATE restrict;