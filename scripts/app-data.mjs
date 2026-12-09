// iOS 앱이 받는 스키장 목록(dist/app/resorts.json). 웹과 같은 데이터(js/data.js)에서 만든다.
// 앱이 날씨를 받을 때 지점 순서가 웹과 달라지면 안 되므로, 날씨 지점은 좌표를 빼고 순서와 구분만 내려준다.
import { isJapan } from '../js/data.js';
import { weatherPoints } from '../js/weather.js';
import { driveTarget } from '../js/traffic.js';

// 유니버설 링크: 공유 주소 /r/{id}(?cam=N) 를 누르면 설치된 iOS 앱이 열린다.
// dist/.well-known/apple-app-site-association(확장자 없음)으로 나가고, vercel.json 이 JSON 형식 헤더를 붙인다.
// 형식은 Apple 문서 "Supporting associated domains" 의 applinks 예시(appIDs, components)를 따른다.
export const APP_ID = 'ACYT69ZGU3.com.jhan.JJWebcam'; // 팀 ID.번들 ID

export function buildSiteAssociation() {
  return {
    applinks: {
      details: [
        {
          appIDs: [APP_ID],
          components: [{ '/': '/r/*', comment: 'Resort share links /r/{id}' }], // 값은 ASCII 로만 둔다
        },
      ],
    },
  };
}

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
