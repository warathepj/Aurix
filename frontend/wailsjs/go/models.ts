export namespace services {
	
	export class BitcoinChartData {
	    currency: string;
	    prices: number[];
	    high: number;
	    low: number;
	    source: string;
	
	    static createFrom(source: any = {}) {
	        return new BitcoinChartData(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.currency = source["currency"];
	        this.prices = source["prices"];
	        this.high = source["high"];
	        this.low = source["low"];
	        this.source = source["source"];
	    }
	}
	export class BitcoinChartResult {
	    data?: BitcoinChartData;
	    updatedAt: string;
	    stale: boolean;
	    cached: boolean;
	    error: string;
	
	    static createFrom(source: any = {}) {
	        return new BitcoinChartResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.data = this.convertValues(source["data"], BitcoinChartData);
	        this.updatedAt = source["updatedAt"];
	        this.stale = source["stale"];
	        this.cached = source["cached"];
	        this.error = source["error"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class BitcoinData {
	    thb: number;
	    usd: number;
	    thbChange24h?: number;
	    usdChange24h?: number;
	    lastUpdated: string;
	    source: string;
	
	    static createFrom(source: any = {}) {
	        return new BitcoinData(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.thb = source["thb"];
	        this.usd = source["usd"];
	        this.thbChange24h = source["thbChange24h"];
	        this.usdChange24h = source["usdChange24h"];
	        this.lastUpdated = source["lastUpdated"];
	        this.source = source["source"];
	    }
	}
	export class BitcoinResult {
	    data?: BitcoinData;
	    updatedAt: string;
	    stale: boolean;
	    cached: boolean;
	    error: string;
	
	    static createFrom(source: any = {}) {
	        return new BitcoinResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.data = this.convertValues(source["data"], BitcoinData);
	        this.updatedAt = source["updatedAt"];
	        this.stale = source["stale"];
	        this.cached = source["cached"];
	        this.error = source["error"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class GoldData {
	    symbol: string;
	    currency: string;
	    unit: string;
	    priceUsd: number;
	    perGramUsd: number;
	    source: string;
	    priceAsOf: string;
	
	    static createFrom(source: any = {}) {
	        return new GoldData(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.symbol = source["symbol"];
	        this.currency = source["currency"];
	        this.unit = source["unit"];
	        this.priceUsd = source["priceUsd"];
	        this.perGramUsd = source["perGramUsd"];
	        this.source = source["source"];
	        this.priceAsOf = source["priceAsOf"];
	    }
	}
	export class GoldResult {
	    data?: GoldData;
	    updatedAt: string;
	    stale: boolean;
	    cached: boolean;
	    error: string;
	
	    static createFrom(source: any = {}) {
	        return new GoldResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.data = this.convertValues(source["data"], GoldData);
	        this.updatedAt = source["updatedAt"];
	        this.stale = source["stale"];
	        this.cached = source["cached"];
	        this.error = source["error"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class WindowSettings {
	    width: number;
	    height: number;
	    x: number;
	    y: number;
	    hasPosition: boolean;
	
	    static createFrom(source: any = {}) {
	        return new WindowSettings(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.width = source["width"];
	        this.height = source["height"];
	        this.x = source["x"];
	        this.y = source["y"];
	        this.hasPosition = source["hasPosition"];
	    }
	}
	export class Settings {
	    bitcoinCurrency: string;
	    clockFormat: string;
	    marketRefreshSeconds: number;
	    weatherRefreshMinutes: number;
	    startOnLogin: boolean;
	    minimizeToTray: boolean;
	    window: WindowSettings;
	
	    static createFrom(source: any = {}) {
	        return new Settings(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.bitcoinCurrency = source["bitcoinCurrency"];
	        this.clockFormat = source["clockFormat"];
	        this.marketRefreshSeconds = source["marketRefreshSeconds"];
	        this.weatherRefreshMinutes = source["weatherRefreshMinutes"];
	        this.startOnLogin = source["startOnLogin"];
	        this.minimizeToTray = source["minimizeToTray"];
	        this.window = this.convertValues(source["window"], WindowSettings);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class WeatherData {
	    temperatureC: number;
	    apparentC: number;
	    humidity: number;
	    weatherCode: number;
	    windKmh: number;
	    isDay: boolean;
	    condition: string;
	    descriptionTh: string;
	    descriptionEn: string;
	    observedAt: string;
	    source: string;
	
	    static createFrom(source: any = {}) {
	        return new WeatherData(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.temperatureC = source["temperatureC"];
	        this.apparentC = source["apparentC"];
	        this.humidity = source["humidity"];
	        this.weatherCode = source["weatherCode"];
	        this.windKmh = source["windKmh"];
	        this.isDay = source["isDay"];
	        this.condition = source["condition"];
	        this.descriptionTh = source["descriptionTh"];
	        this.descriptionEn = source["descriptionEn"];
	        this.observedAt = source["observedAt"];
	        this.source = source["source"];
	    }
	}
	export class WeatherResult {
	    data?: WeatherData;
	    updatedAt: string;
	    stale: boolean;
	    cached: boolean;
	    error: string;
	
	    static createFrom(source: any = {}) {
	        return new WeatherResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.data = this.convertValues(source["data"], WeatherData);
	        this.updatedAt = source["updatedAt"];
	        this.stale = source["stale"];
	        this.cached = source["cached"];
	        this.error = source["error"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

