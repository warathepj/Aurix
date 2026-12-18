package services

// MapWeatherCode converts a WMO weather code into a frontend condition key,
// a Thai description, and an English description.
func MapWeatherCode(code int) (condition, descriptionTH, descriptionEN string) {
	switch code {
	case 0:
		return "clear", "ท้องฟ้าแจ่มใส", "CLEAR SKY"
	case 1:
		return "partly-cloudy", "มีเมฆเล็กน้อย", "MAINLY CLEAR"
	case 2:
		return "partly-cloudy", "มีเมฆบางส่วน", "PARTLY CLOUDY"
	case 3:
		return "cloudy", "เมฆมาก", "OVERCAST"
	case 45, 48:
		return "fog", "หมอก", "FOG"
	case 51, 53, 55, 56, 57:
		return "rain", "ฝนละออง", "DRIZZLE"
	case 61, 63, 65, 66, 67:
		return "rain", "ฝนตก", "RAIN"
	case 71, 73, 75, 77:
		return "snow", "หิมะตก", "SNOW"
	case 80, 81, 82:
		return "rain", "ฝนตกเป็นช่วง ๆ", "RAIN SHOWERS"
	case 85, 86:
		return "snow", "หิมะตกเป็นช่วง ๆ", "SNOW SHOWERS"
	case 95, 96, 99:
		return "thunder", "พายุฟ้าคะนอง", "THUNDERSTORM"
	default:
		return "cloudy", "สภาพอากาศไม่ทราบ", "UNKNOWN"
	}
}
