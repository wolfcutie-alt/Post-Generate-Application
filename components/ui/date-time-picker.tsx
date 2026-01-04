"use client"

import * as React from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Calendar } from "lucide-react"
import { cn } from "@/lib/utils"

interface DateTimePickerProps {
  value?: Date
  onChange?: (date: Date | null) => void
  minDate?: Date
  className?: string
  disabled?: boolean
}

export function DateTimePicker({ value, onChange, minDate, className, disabled }: DateTimePickerProps) {
  const [dateValue, setDateValue] = React.useState<string>("")
  const [timeValue, setTimeValue] = React.useState<string>("")

  React.useEffect(() => {
    if (value) {
      const date = new Date(value)
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, "0")
      const day = String(date.getDate()).padStart(2, "0")
      const hours = String(date.getHours()).padStart(2, "0")
      const minutes = String(date.getMinutes()).padStart(2, "0")
      
      setDateValue(`${year}-${month}-${day}`)
      setTimeValue(`${hours}:${minutes}`)
    } else {
      setDateValue("")
      setTimeValue("")
    }
  }, [value])

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newDate = e.target.value
    setDateValue(newDate)
    updateDateTime(newDate, timeValue)
  }

  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = e.target.value
    setTimeValue(newTime)
    updateDateTime(dateValue, newTime)
  }

  const updateDateTime = (date: string, time: string) => {
    if (date && time && onChange) {
      const dateTime = new Date(`${date}T${time}`)
      if (!isNaN(dateTime.getTime())) {
        onChange(dateTime)
      }
    } else if (!date || !time) {
      onChange?.(null)
    }
  }

  const getMinDate = () => {
    if (minDate) {
      const year = minDate.getFullYear()
      const month = String(minDate.getMonth() + 1).padStart(2, "0")
      const day = String(minDate.getDate()).padStart(2, "0")
      return `${year}-${month}-${day}`
    }
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, "0")
    const day = String(now.getDate()).padStart(2, "0")
    return `${year}-${month}-${day}`
  }

  const getMinTime = () => {
    if (!dateValue || !minDate) return undefined
    const selectedDate = new Date(dateValue)
    const minDateOnly = new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate())
    const selectedDateOnly = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate())
    
    if (selectedDateOnly.getTime() === minDateOnly.getTime()) {
      const hours = String(minDate.getHours()).padStart(2, "0")
      const minutes = String(minDate.getMinutes()).padStart(2, "0")
      return `${hours}:${minutes}`
    }
    return undefined
  }

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center gap-2">
        <Calendar className="w-4 h-4 text-muted-foreground" />
        <Label className="text-sm font-medium">Schedule Date & Time</Label>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label htmlFor="date-input" className="text-xs text-muted-foreground">
            Date
          </Label>
          <Input
            id="date-input"
            type="date"
            value={dateValue}
            onChange={handleDateChange}
            min={getMinDate()}
            disabled={disabled}
            className="w-full"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="time-input" className="text-xs text-muted-foreground">
            Time
          </Label>
          <Input
            id="time-input"
            type="time"
            value={timeValue}
            onChange={handleTimeChange}
            min={getMinTime()}
            disabled={disabled}
            className="w-full"
          />
        </div>
      </div>
    </div>
  )
}

