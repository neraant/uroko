export const callEn = {
  page: {
    title: "Lesson call",
  },
  status: {
    startsAt: "The lesson starts on {time}.",
    early: "You can join from {time}. Meanwhile, check your camera and sound.",
    waiting: "The tutor hasn’t started the call yet. You can come in and wait.",
    open: "You can join now.",
    removed: "The tutor removed you from this call. You can return when they let you back in.",
    ended: "This call is over",
    cancelled: "This lesson is cancelled",
    meet: "This lesson is held in Google Meet",
    addMeetLink: "Add a Google Meet link so that everyone can join",
    noMeetLink: "The tutor hasn’t added the Google Meet link yet",
    inPerson: "This lesson is held in person",
  },
  join: "Join the call",
  meet: {
    join: "Join in Google Meet",
    openWorkspace: "Open the board and chat",
    add: "Add a link",
    change: "Change the link",
    title: "Lesson in Google Meet",
    description: "Create a meeting in Google Meet and paste its link. Everyone in the lesson will join by it.",
    link: "Google Meet link",
    cancel: "Cancel",
    save: "Save the link",
  },
  backToLesson: "Back to the lesson",
  waitingRoom: {
    title: "Waiting for the tutor",
    description: "You’ll enter the call by yourself as soon as the tutor starts it. Keep this page open.",
    back: "Go back",
  },
  room: {
    connecting: "Connecting…",
    connected: "You’re in the call",
    participants: "In the call",
    you: "You",
    tutor: "Tutor",
    admin: "Administrator",
    leave: "Leave the call",
    rejoin: "Join again",
    back: "Go back",
    switchToMeet: "Switch to Google Meet",
    failed: "Couldn’t connect to the call",
    joinedElsewhere: "You’re no longer in the call here",
    joinedElsewhereDescription: "You joined it from another tab or device.",
    reconnecting: "The connection was lost. Returning you to the call…",
    controls: "Call controls",
    camera: "Camera: {name}",
    microphoneOn: "Microphone is on",
    microphoneOff: "Microphone is off",
    weakConnection: "Weak connection",
    shareScreen: "Share screen",
    stopSharing: "Stop sharing",
    screen: "Screen: {name}",
    yourScreen: "Everyone in the call sees your screen",
    screenFailed: "Couldn’t share the screen. Try again.",
    soundBlocked: "The browser has blocked the sound of the call",
    allowSound: "Turn on sound",
    muted: "Your microphone was turned off",
    mutedDescription: "Turn it on again when you want to speak.",
    handRaised: "Hand raised",
    tutorAway: "The tutor has left the call",
    closesAt: "The call closes at {time} if the tutor doesn’t return.",
    ending: "Ending the call…",
    shownToAll: "Shown to all",
  },
  hand: {
    raise: "Raise hand",
    lower: "Lower hand",
    lowerOf: "Lower hand: {name}",
    queue: "Raised hands",
  },
  end: {
    action: "End for everyone",
    title: "End the call for everyone?",
    description:
      "Everyone will leave the call. If you only step away, leave the call instead: it stays open for 10 minutes and waits for the tutor.",
    cancel: "Stay in the call",
    submit: "End the call",
  },
  panels: {
    title: "Lesson panels",
    allClosed: "Choose what to open with the buttons below.",
    enlarge: "Enlarge: {panel}",
    shrink: "Make smaller: {panel}",
  },
  material: {
    show: "Show to everyone",
    shown: "The file is shown to everyone in the lesson",
  },
  moderation: {
    manage: "Manage {name}",
    mute: "Mute microphone",
    remove: "Remove from the call",
    removed: "{name} was removed from the call",
    letBack: "Let back in",
  },
  errors: {
    CALL_NOT_FOUND: "There is no such call, or it isn’t available to you.",
    CALL_NOT_MODERATOR: "Only the tutor can do this.",
    CALL_NOT_STUDENT: "Only a student can raise a hand.",
    CALL_PARTICIPANT_NOT_FOUND: "This student isn’t in the lesson any more.",
    CALL_NOT_OPEN: "You can’t join this call right now. Go back to see why.",
    CALL_MATERIAL_NOT_VIEWABLE: "This type of file doesn’t open in the call.",
    CALL_VIDEO_UNAVAILABLE:
      "Video calls don’t work right now. Try again in a few minutes. If it doesn’t help, agree on another way to hold the lesson.",
  },
  deviceTest: {
    camera: {
      label: "Camera",
      preview: "Your camera",
      allowAccess: "If the browser asks, allow the camera and microphone.",
      isOff: "Camera is off",
      turnOn: "Turn on camera",
      turnOff: "Turn off camera",
    },
    microphone: {
      label: "Microphone",
      isOff: "Microphone is off",
      turnOn: "Turn on microphone",
      turnOff: "Turn off microphone",
      saySomething: "Say something and the bar will move.",
      heard: "We can hear you.",
    },
    speaker: {
      label: "Speakers",
      systemDefault: "System speakers",
      play: "Play a test sound",
      playing: "Playing…",
      hint: "You should hear three notes.",
      played: "Didn’t hear anything? Turn up the volume or choose other speakers.",
      failed: "The sound didn’t play. Choose other speakers and try again.",
    },
    problem: {
      tryAgain: "Try again",
      joinAnyway: "You can also join the lesson without it.",
      blocked: {
        title:
          "The browser doesn’t let Uroko use the {devices, select, camera {camera} microphone {microphone} other {camera and microphone}}",
        steps: {
          chrome:
            "Click the icon to the left of the page address and turn on the camera and microphone. Then press “Try again”.",
          edge: "Click the lock to the left of the page address, open “Permissions for this site” and allow the camera and microphone. Then press “Try again”.",
          firefox:
            "Click the crossed-out icon to the left of the page address and remove the block. Then press “Try again” and allow access.",
          safari:
            "In the menu choose Safari → Settings → Websites, open Camera and then Microphone, and choose “Allow” for this site. Then reload the page.",
          safariIos:
            "Tap the page menu button next to the address, open the website settings and allow the camera and microphone. Then reload the page.",
          iosApp:
            "Open the Settings app on your device, find your browser in the list of apps and turn on the camera and microphone. Then reload the page.",
          other: "Allow the camera and microphone for this site in the browser settings. Then reload the page.",
        },
        system:
          "If that doesn’t help, check the privacy settings of your computer or phone: the browser needs access there too.",
      },
      missing: {
        title:
          "{devices, select, camera {No camera found} microphone {No microphone found} other {No camera or microphone found}}",
        description: "Connect the device and press “Try again”.",
      },
      busy: {
        title:
          "{devices, select, camera {The camera doesn’t respond} microphone {The microphone doesn’t respond} other {The camera and microphone don’t respond}}",
        description: "Another app may be using it. Close other video calls and press “Try again”.",
      },
      unsupported: {
        title: "This browser can’t make video calls",
        description: "Open this page in the latest Chrome, Safari, Edge or Firefox.",
      },
      unknown: {
        title:
          "{devices, select, camera {The camera didn’t turn on} microphone {The microphone didn’t turn on} other {The camera and microphone didn’t turn on}}",
        description: "Press “Try again”. If that doesn’t help, reload the page.",
      },
    },
  },
  lesson: {
    title: "Call",
  },
} as const;
