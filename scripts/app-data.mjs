// iOS 앱이 받는 스키장 목록(dist/app/resorts.json). 웹과 같은 데이터(js/data.js)에서 만든다.
// 앱이 날씨를 받을 때 지점 순서가 웹과 달라지면 안 되므로, 날씨 지점은 좌표를 빼고 순서와 구분만 내려준다.
import { isJapan } from '../js/data.js';
import { weatherPoints } from '../js/weather.js';
import { driveTarget } from '../js/traffic.js';

export function buildAppResorts(resorts) {
  return {
    version: 1,
    resorts: resorts.map((r) => {
      const domestic = !isJapan(r);
      const { lat, lon } = driveTarget(r);
      return {
        id: r.id,
        name: r.name,
        country: domestic ? 'kr' : 'jp',
        navi: domestic, // 길찾기는 국내만
        drive: domestic ? { lat, lon } : null,
        slopes: r.slopes ?? [],
      };
    }),
    weatherPoints: weatherPoints(resorts).map(({ id, level }) => ({ id, level })),
  };
}
