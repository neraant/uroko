type TrackVideosType = {
  update: (tracks: MediaStreamTrack[]) => void;
  findPlayingVideo: (track: MediaStreamTrack) => HTMLVideoElement | null;
  close: () => void;
};

export function createTrackVideos(): TrackVideosType {
  const videos = new Map<MediaStreamTrack, HTMLVideoElement>();

  function update(tracks: MediaStreamTrack[]) {
    for (const [track, video] of videos) {
      if (tracks.includes(track)) continue;
      video.srcObject = null;
      videos.delete(track);
    }

    for (const track of tracks) {
      if (videos.has(track)) continue;
      const video = document.createElement("video");
      video.muted = true;
      video.playsInline = true;
      video.srcObject = new MediaStream([track]);
      videos.set(track, video);
      video.play().catch(() => undefined);
    }
  }

  return {
    update,
    findPlayingVideo: (track) => {
      const video = videos.get(track);
      const isPlaying =
        video && !video.paused && track.readyState === "live" && video.readyState >= video.HAVE_CURRENT_DATA;
      return isPlaying && video.videoWidth > 0 ? video : null;
    },
    close: () => update([]),
  };
}
