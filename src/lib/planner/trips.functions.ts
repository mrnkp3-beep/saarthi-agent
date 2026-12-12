import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { chatSchema, itinerarySchema } from "./itinerary";

export const listTrips = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("trips")
      .select("id,itinerary,chat,updated_at")
      .order("updated_at", { ascending: false })
      .limit(100);
    if (error) throw new Error("Your trips couldn't be loaded. Please try again.");
    return (data ?? []).flatMap((row) => {
      const trip = itinerarySchema.safeParse(row.itinerary);
      const chat = z.array(chatSchema).safeParse(row.chat);
      return trip.success
        ? [
            {
              id: row.id,
              itinerary: trip.data,
              chat: chat.success ? chat.data : [],
              updatedAt: row.updated_at,
            },
          ]
        : [];
    });
  });
export const saveTrip = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value) =>
    z
      .object({
        id: z.string().uuid(),
        itinerary: itinerarySchema,
        chat: z.array(chatSchema).max(100),
      })
      .parse(value),
  )
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("trips")
      .upsert({
        id: data.id,
        user_id: context.userId,
        itinerary: data.itinerary,
        chat: data.chat,
        updated_at: new Date().toISOString(),
      });
    if (error) throw new Error("Your trip couldn't be saved. Please try again.");
    return { id: data.id };
  });
