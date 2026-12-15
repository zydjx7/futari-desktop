import { isNest } from "./geometry.js";

const furniture = [
  ["bed","上小床"], ["cage","进兔笼"], ["tent","钻帐篷"], ["mat","躺软垫"],
  ["tunnel","钻木桶"], ["ball","拱柳枝球"], ["applewood","啃苹果枝"],
  ["openbook","翻绘本"], ["bell","听铃铛"], ["teaset","看茶具"],
  ["xmastree","探圣诞树"], ["giftbox","拆礼物"], ["rockinghorse","玩木马"],
  ["lantern","看夜灯"], ["bowl","去食盆"],
];

export function gestureGroups({settings, placed}) {
  const groups = [
    ["表情与互动", [
      ["pet","摸头"], ["drag_hold","拖动挤眼"], ["tilt","歪头"], ["listen","侧耳听"],
      ["alert","警觉竖耳"], ["startle","受惊轻跳"], ["sniff","嗅探"], ["heart","冒爱心"],
      ["groom","小爪洗脸"], ["groom2","甩手洗大脸"], ["nibble","啃草鼓腮"], ["read","慢眨打盹"],
    ]],
    ["起身与活动", [
      ["idle_front","日常端坐"], ["idle_paws","四爪端坐"],
      ["standLift","微微起身"], ["standHalf","半站起身"], ["stand","站立张望"], ["stretch","伸懒腰"],
      ["walk","小步走"], ["leap","侧面撒欢跳"], ["binky","开心扭身跳"], ["dig","正面刨地"], ["digProfile","侧身刨地"],
      ["chin","蹭下巴"], ["back","背身"], ["peek","回头偷看"],
    ]],
    ["休息", [
      ["loaf","揣手蹲"], ["sploot","趴卧"], ["flop","翻肚皮"],
      ...("sleep_nest" in settings ? [["roundnap","团身闭眼睡"],["bellynap","仰躺抱爪睡"]] : []),
    ]],
  ];
  const available = furniture.filter(([id]) => id === "bed" ? placed.some(isNest) : placed.includes(id));
  if (settings.mode !== "hidden" && available.length) groups.push(["和道具玩",available]);
  return groups;
}

// These UI-only actions use the existing stage relay on both desktop platforms.
export const stageGestures = ["idle_paws", "idle_front", "digProfile"];

// Older shells have a shorter native menu. Only forward actions that
// appear in the current notebook. Internal commands such as drop never qualify.
export function canRelayGesture(view, key) {
  return Boolean(view?.visible && !view.camera && !view.selecting &&
    view.settings.mode !== "hidden" && !view.settings.sleep_nest &&
    gestureGroups(view).some(([,items]) => items.some(([id]) => id === key)));
}
