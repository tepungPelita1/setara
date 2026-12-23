"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { Theme } from "@/lib/theme";
import { chooseTheme, readTheme, subscribeTheme } from "./theme-store";

const THEMES: { value: Theme; label: string; icon: LucideIcon }[] = [
  { value: "system", label: "Ikut sistem", icon: Monitor },
  { value: "light", label: "Cerah", icon: Sun },
  { value: "dark", label: "Gelap", icon: Moon },
];

export function ThemeCard() {
  // Null on the server and while hydrating: nothing is marked until the real choice is known.
  const theme = useSyncExternalStore<Theme | null>(subscribeTheme, readTheme, () => null);
  return (
    <Card>
      <CardHeader><CardTitle>Tema</CardTitle></CardHeader>
      <CardContent>
        <ToggleGroup
          aria-label="Tema" className="grid w-full grid-cols-3" value={theme ? [theme] : []}
          onValueChange={([next]) => { if (next) chooseTheme(next as Theme); }}
        >
          {THEMES.map(({ value, label, icon: Icon }) => (
            <ToggleGroupItem key={value} value={value} className="h-auto min-w-0 flex-col rounded-item px-1 py-2.5">
              <Icon />{label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </CardContent>
    </Card>
  );
}
