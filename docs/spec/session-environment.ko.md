# 세션 환경

[English](session-environment.md)

terminal 탭은 값을 탭의 시작 매개변수에 넣지 않은 변수로 프로그램을 시작할 수 있다. 호출자는 탭의 page에서 선언된 명령
`terminal.session.stage`로 변수를 스테이지해 핸들을 받고, 같은 page에서 `terminal.session.start {handle}`로 세션을 시작한다. 이 명령이
핸들을 리딤한다. 값은 vt 사이드카로 보내는 open 요청의 프로세스 환경으로만 프로그램에 도달한다([vt-core open](https://github.com/soksak-app/vt/blob/main/docs/spec/vt-core.md)).

## 지연 시작

- 시작 매개변수가 `deferred: true`인 탭은 page가 로드되어도 세션을 열지 않는다. 세션은 `terminal.session.start`로만 열린다.
  `deferred`가 없으면 시작 매개변수가 page 로드 시 세션을 열며, 변수는 전달되지 않는다. 이유: page 로드 시 열린 세션은 호출자가 변수를
  스테이지하기 전에 프로그램을 시작한다.
- `deferred`가 없는 탭에서 `terminal.session.start`는 `session is not deferred`로 거부된다. 탭의 두 번째 시작은
  `session already started`로 거부되며 세션은 열리지 않는다.

## 핸들

- 핸들은 `crypto.getRandomValues`의 128비트 난수이며 소문자 16진수 32자로 쓴다. 스테이지한 page 밖에서는 아무것도 가리키지 않는다.
  핸들은 스테이지한 탭의 page에서만 유효하다.
- `terminal.session.stage {variables: [{name, value}]}`는 변수를 page의 메모리에 두고 `{handle}`을 돌려준다. `variables` 매개변수는
  `"secret": true`로 선언되므로 명령 런타임은 변수를 secret 표시로만 기록한다([명령 매개변수](https://github.com/soksak-app/core/blob/main/https://github.com/soksak-app/core/blob/main/docs/spec/exposure.md#command-parameters)).
  텍스트 멤버 `name`과 `value`를 가진 객체가 아닌 변수는 거부되며, 비어 있거나 `=` 또는 NUL을 담은 `name`과 NUL을 담은 `value`도 거부된다.
  거부 메시지는 색인과 멤버를 밝히며 값은 밝히지 않는다.
- `terminal.session.start {handle}`는 핸들을 한 번 리딤한다. 세션을 열기 전에 스테이지된 변수를 저장소에서 제거한 뒤 그 변수로 세션을 연다.
  알 수 없거나, 이미 쓰였거나, 만료되었거나, 다른 page에 스테이지된 핸들은 `session handle is not staged`로 거부되며 세션은 열리지 않는다.
- page는 리딤한 변수를 탭의 생애 동안 메모리에 둔다. 그래야 sidecar가 다시 연결될 때 프로그램이 같은 변수로 열린다. 변수는 레이아웃, 상태 값,
  로그 기록, 시작 매개변수 어디에도 쓰지 않으며, 표면이 닫히거나 page가 언로드되면 메모리에서 사라진다.

## 수명

- 리딤되지 않은 핸들은 스테이지한 뒤 60초에 만료된다. 리딤되지 않은 스테이지 핸들을 알려주는 이벤트 원천이 없으므로 만료는 타이머다.
  타이머가 울리면 page는 핸들을 제거하고, 핸들과 값을 담지 않은 로그 기록 `session.handle.expired`를 쓴다.
- 표면이 닫힐 때(`closing` 신호)와 page가 언로드될 때(`pagehide`) 모든 스테이지 핸들을 지우고 만료 타이머를 취소하며, 리딤된 변수도 지운다.

## open 요청

- 핸들로 하는 시작은 vt 사이드카에 `program`, `args`와 함께 `{name, value}` 객체의 배열인 `env`를 담아 open 요청을 보낸다.
- 로그 기록 `session.open`은 프로그램, 인자, 디렉터리, `environment`의 변수 개수를 담는다. 값은 담지 않는다.

## 웹 주소

- 설정 `browser`(웹 주소를 창에서 열기, Toggle, 기본값 켬)는 탭의 각 세션 open 요청에 `browser: true`를 더하고, plugin은 이를 background
  세션의 요청 field `browser`로 연결한다(`background.settings`). 그래서 view 없이 시작하는 세션도 이를 받는다. 설정이 꺼지면 요청에
  `browser` member가 없다.
- `browser: true`이면 vt 사이드카가 세션에 `BROWSER`를 준다. 이는 `http`나 `https` 주소 하나를 `sok open`에 넘기는 명령이다. 또
  `PATH` 맨 앞에 `open`을 두어 그런 주소 하나는 같이 넘기고 다른 모든 호출은 시스템의 opener에 그대로 넘긴다
  ([vt-core open](https://github.com/soksak-app/vt/blob/main/docs/spec/vt-core.md), vt S305). `sok open`은 세션의 창에 있는 웹 plugin에서
  주소를 기본으로 모달로 연다. 세션의 프로그램은 `BROWSER_TARGET`으로 다른 자리를 고른다(core [opening an address](https://github.com/soksak-app/core/blob/main/docs/spec/cli.md#opening-an-address)).
  예: `export BROWSER_TARGET=split:right`, `modal,tab=split:bottom`.
- 설정의 변경은 셸 설정처럼 그 뒤에 열린 세션에 적용된다.
- `plugin.json`은 VT 사이드카 `^0.0.55`를 요구한다. 0.0.55는 open 요청의 `browser`를 받는 첫 release이고, 0.0.54는 이를 무시하므로
  그 세션은 `BROWSER`도 통합의 `open`도 받지 않는다.

## 변경 파일

- `ui/session-handles.js`: 스테이지 핸들의 저장소, 만료, page 종료 시 지우기.
- `ui/agent-role.js`: 시작 매개변수 `program`, `args`, `role`과 `deferred`. `handle` 시작 매개변수는 제거한다.
- `ui/terminal.js`: 지연 시작, 명령 `terminal.session.stage`와 `terminal.session.start`, open 대상의 `env`, 값 없는 로그 기록.
- `plugin.json`: 명령 `terminal.session.stage`와 `terminal.session.start`, 시작 매개변수 `deferred`.
