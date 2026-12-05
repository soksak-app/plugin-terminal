# Timers

[English](timers.md)

timer는 시간이 지나서 끝나는 대기이며, 어떤 event도 그것을 시작하지 않는다. page는 어떤 event도 대기를 끝낼 수 없을 때만 timer를
걸고, 호출 옆에 이유를 밝힌다. `make check`는 `node scripts/check-timers.mjs`를 실행한다. 이 검사는 page의 모든 timer(`ui/`의 파일.
test, window check, acceptance, script는 검사 code다)를 찾고, 이유가 없는 timer가 있으면 실패한다.

## What is a timer

- `setTimeout`, `setInterval`, `requestAnimationFrame`의 호출. window나 view의 member로 부르는 것도 포함한다.
- 조건이 clock(`Date.now()`, `performance.now()`, `now()` 또는 clock의 `now()`)을 읽는 반복문: `while`과 `do … while`의 조건,
  세 부분으로 된 `for`의 조건 부분이다. 반복문의 본문이나 `for`의 시작 부분이 clock을 읽는 것은 반복문을 timer로 만들지 않고,
  `for … of`와 `for … in`에는 조건이 없다.
- 호출자를 위해 timer를 거는 함수는 timer port다. 그 timer는 `timer port`를 밝히고, port의 각 호출이 자기 이유를 밝힌다.

## The reason

이유는 timer가 있는 줄이나 그 바로 위 주석 줄에서 주석을 여는 다음 형식 중 하나다. 콜론 뒤의 글은 10자 이상이다:

- `timer after <event>: <reason>`: timer가 이름 붙은 event 뒤에 오는 것을 미루거나 모은다. 크기 변경 뒤에 보내는 크기 같은 것이다.
- `timer bound <event>: <reason>`: timer가 오지 않을 수 있는 이름 붙은 event의 대기를 제한한다. 답 같은 것이다.
- `timer clock <event>: <reason>`: 지난 시간 자체가 입력이다. 스테이지된 핸들의 수명 같은 것이며, 이유는 timer가 내는 event를
  밝힌다.
- `timer port: <reason>`: 함수가 호출자의 timer를 건다.

`timer:`로 시작하거나 `timer`, 네 종류 중 하나와 콜론으로 시작하면서 대소문자와 상관없이 다른 형식인 주석은 실패한다. 그래서
형식이 틀린 이유가 일반 글로 넘어가지 않는다. event가 있는 대기는 timer 없이 그 event를 쓴다. polling은 세 이유 어디에도 맞지 않는다.
