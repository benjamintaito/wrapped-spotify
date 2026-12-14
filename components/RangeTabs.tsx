"use client"

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TIME_RANGE_OPTIONS, type TimeRange } from "@/lib/spotify"

interface RangeTabsProps {
  value: TimeRange
  onChange: (range: TimeRange) => void
}

/** Selector de período compartido por las páginas de canciones, artistas y géneros. */
export function RangeTabs({ value, onChange }: RangeTabsProps) {
  return (
    <Tabs value={value} onValueChange={(next) => onChange(next as TimeRange)}>
      <TabsList className="w-full" aria-label="Período">
        {TIME_RANGE_OPTIONS.map((option) => (
          <TabsTrigger key={option.value} value={option.value} className="flex-1 text-xs md:text-sm">
            {option.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
