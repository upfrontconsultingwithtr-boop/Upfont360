import { mapPrivateVoiceFiles } from '../lib/private-voice-pack'

test('accepts the local renderer zero-padded filenames in turn order', () => {
  const objectUrl=jest.spyOn(URL,'createObjectURL').mockImplementation(asset=>'blob:'+(asset as File).name)
  try {
    const a=new File(['a'],'episode-pilot-01.wav')
    const b=new File(['b'],'episode-pilot-02.wav')
    const turns=[{id:'episode-pilot-1',speaker:'tiff'},{id:'episode-pilot-2',speaker:'reco'}]
    const result=mapPrivateVoiceFiles([b,a],turns)
    expect(result.count).toBe(2)
    expect(result.files).toEqual({'episode-pilot-1':'blob:episode-pilot-01.wav','episode-pilot-2':'blob:episode-pilot-02.wav'})
  } finally { objectUrl.mockRestore() }
})
