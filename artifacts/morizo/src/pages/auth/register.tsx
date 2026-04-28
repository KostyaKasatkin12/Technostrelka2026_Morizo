import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRegister, getGetMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertCircle } from "lucide-react";

const registerSchema = z.object({
  email: z.string().email("Неверный формат email"),
  password: z.string().min(6, "Пароль минимум 6 символов"),
  nickname: z.string().min(2, "Никнейм от 2 символов").max(32, "Никнейм до 32 символов"),
  ageGroup: z.enum(["age_14_15", "age_16_17"], { required_error: "Выберите возраст" })
});

type RegisterForm = z.infer<typeof registerSchema>;

export default function Register() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const registerMutation = useRegister();

  const form = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: "",
      password: "",
      nickname: "",
      ageGroup: undefined as any
    },
  });

  const onSubmit = (data: RegisterForm) => {
    form.clearErrors("root");
    registerMutation.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        setLocation("/");
      },
      onError: (err: any) => {
        const msg = err?.response?.data?.error || err?.message || "Ошибка регистрации";
        form.setError("root", { message: msg });
      }
    });
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 py-12">
      <div className="w-full max-w-md p-8 border-2 border-border bg-card">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-black uppercase tracking-tight text-primary">Регистрация</h1>
          <p className="text-muted-foreground mt-2 font-mono text-sm">Твой пропуск в город.</p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="nickname"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="uppercase text-xs font-bold text-muted-foreground">Никнейм</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="GhostFace_99" 
                      {...field} 
                      className="h-12 border-2 focus-visible:ring-primary focus-visible:border-primary rounded-none bg-background font-mono"
                      data-testid="input-nickname"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="uppercase text-xs font-bold text-muted-foreground">Email</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="твой@email.ru" 
                      {...field} 
                      className="h-12 border-2 focus-visible:ring-primary focus-visible:border-primary rounded-none bg-background font-mono"
                      data-testid="input-email"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="uppercase text-xs font-bold text-muted-foreground">Пароль</FormLabel>
                  <FormControl>
                    <Input 
                      type="password" 
                      placeholder="Минимум 6 символов" 
                      {...field} 
                      className="h-12 border-2 focus-visible:ring-primary focus-visible:border-primary rounded-none bg-background font-mono"
                      data-testid="input-password"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="ageGroup"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="uppercase text-xs font-bold text-muted-foreground">Возраст</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="h-12 border-2 focus:ring-primary focus:border-primary rounded-none bg-background font-mono" data-testid="select-age">
                        <SelectValue placeholder="Выбери возраст" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="rounded-none border-2 border-border">
                      <SelectItem value="age_14_15" className="font-mono focus:bg-primary/20">14-15 лет</SelectItem>
                      <SelectItem value="age_16_17" className="font-mono focus:bg-primary/20">16-17 лет</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {form.formState.errors.root && (
              <div className="flex items-start gap-2 p-3 border-2 border-destructive bg-destructive/10 text-destructive text-sm font-mono">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                {form.formState.errors.root.message}
              </div>
            )}

            <Button 
              type="submit" 
              className="w-full h-12 bg-primary text-primary-foreground hover:bg-primary/90 rounded-none font-bold uppercase tracking-wider text-lg"
              disabled={registerMutation.isPending}
              data-testid="button-register"
            >
              {registerMutation.isPending ? "Создание..." : "Погнали"}
            </Button>
          </form>
        </Form>

        <div className="mt-8 text-center text-sm text-muted-foreground">
          Уже есть аккаунт?{" "}
          <Link href="/login" className="text-primary hover:underline font-bold uppercase">
            Войти
          </Link>
        </div>
      </div>
    </div>
  );
}
