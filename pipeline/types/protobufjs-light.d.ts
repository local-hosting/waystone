declare module 'protobufjs/light' {
  type ProtobufType = {
    encode: (message: unknown) => { finish: () => Uint8Array };
    decode: (buffer: Uint8Array) => unknown;
    verify: (message: unknown) => string | null;
    create: (properties?: Record<string, unknown>) => unknown;
  };

  type ProtobufRootCtor = {
    new (): {
      load: (...args: unknown[]) => Promise<unknown>;
      lookupType: (name: string) => ProtobufType;
    };
    fromJSON: (json: unknown) => { lookupType: (name: string) => ProtobufType };
  };

  const protobuf: { Root: ProtobufRootCtor };
  export default protobuf;
}
