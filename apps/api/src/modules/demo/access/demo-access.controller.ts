import type { IncomingMessage, ServerResponse } from "node:http";
import { demoEntrySchema, type DemoEntry } from "@noon-kitchen/contracts";
import { Body, Controller, HttpCode, Inject, Post, Req, Res } from "@nestjs/common";
import { Public } from "../../../shared/auth/index.js";
import { SESSION_READER, type SessionReader } from "../../identity/index.js";
import { DemoAccessService } from "./demo-access.service.js";

const NO_CONTENT = 204;

/** Entrada a la demo (RF-80). */
@Public()
@Controller("demo/session")
export class DemoAccessController {
  constructor(
    @Inject(SESSION_READER) private readonly sessionReader: SessionReader,
    private readonly demoAccessService: DemoAccessService,
  ) {}

  @Post()
  @HttpCode(NO_CONTENT)
  async enter(
    @Body({ schema: demoEntrySchema }) { role }: DemoEntry,
    @Req() request: IncomingMessage,
    @Res({ passthrough: true }) response: ServerResponse,
  ): Promise<void> {
    const current = await this.sessionReader.read(request.headers);
    const visit = { role, currentUserId: current?.id ?? null };
    const cookies = await this.demoAccessService.enter(visit, new Date());
    response.setHeader("set-cookie", cookies);
  }
}
