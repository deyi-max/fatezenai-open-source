declare module "lunar-javascript" {
  export const Solar: {
    fromYmd(year: number, month: number, day: number): SolarDate;
    fromYmdHms(
      year: number,
      month: number,
      day: number,
      hour: number,
      minute: number,
      second: number,
    ): SolarDate;
  };

  export const LunarUtil: {
    getJiaZiIndex(ganZhi: string): number;
  };

  export type SolarDate = {
    getLunar(): LunarDate;
    getYear(): number;
    getMonth(): number;
    getDay(): number;
    getHour(): number;
    getMinute(): number;
    getSecond(): number;
  };

  export type JieQi = {
    getName(): string;
    getSolar(): SolarDate;
  };

  export type LunarDate = {
    getYear(): number;
    getMonth(): number;
    getDay(): number;
    getYearGan(): string;
    getYearZhi(): string;
    getMonthGan(): string;
    getMonthZhi(): string;
    getDayGan(): string;
    getDayGanExact(): string;
    getDayZhi(): string;
    getDayZhiExact(): string;
    getTimeGan(): string;
    getTimeZhi(): string;
    getYearInGanZhi(): string;
    getYearInGanZhiExact(): string;
    getMonthInGanZhi(): string;
    getMonthInGanZhiExact(): string;
    getDayInGanZhi(): string;
    getDayInGanZhiExact(): string;
    getDayInGanZhiExact2(): string;
    getSolar(): SolarDate;
    getPrevJie(wholeDay?: boolean): JieQi | null;
    getNextJie(wholeDay?: boolean): JieQi | null;
    getNextJieQi(wholeDay?: boolean): JieQi | null;
    getPrevJieQi(wholeDay?: boolean): JieQi | null;
    getEightChar(): EightChar;
    toString(): string;
  };

  export type EightChar = {
    getYearGan(): string;
    getYearZhi(): string;
    getMonthGan(): string;
    getMonthZhi(): string;
    getDayGan(): string;
    getDayZhi(): string;
    getTimeGan(): string;
    getTimeZhi(): string;
    getLunar(): LunarDate;
    getYun(gender: number, sect?: 1 | 2): Yun;
  };

  export type Yun = {
    isForward(): boolean;
    getDaYun(): DaYun[];
  };

  export type DaYun = {
    getStartAge(): number;
    getEndAge(): number;
    getStartYear?: () => number;
    getEndYear?: () => number;
    getGanZhi(): string;
  };
}
